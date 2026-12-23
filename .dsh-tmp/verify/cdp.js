// Robust CDP client: connect to a headless Edge, enable Runtime, then evaluate a function
// that reports the on-page geometry of every logo mark. This is the definitive answer for
// "is the footer mark laid out with zero/nonzero size".
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto"), net = require("net"), http = require("http");
const { spawn, execFileSync } = require("child_process");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

const sleep = ms => new Promise(r => setTimeout(r, ms));
function httpJSON(port, p) {
  return new Promise((res, rej) => {
    http.get({ host: "127.0.0.1", port, path: p }, r => { let d = ""; r.on("data", c => d += c); r.on("end", () => { try { res(JSON.parse(d)); } catch (e) { rej(new Error(d.slice(0, 160))); } }); }).on("error", rej);
  });
}

// RFC6455 client with correct per-frame assembly (server frames are unmasked).
function ws(url) {
  return new Promise((resolve, reject) => {
    const m = url.match(/^ws:\/\/([^:/]+):(\d+)(\/.*)$/);
    const [, host, portS, p] = m; const port = Number(portS);
    const key = crypto.randomBytes(16).toString("base64");
    const sock = net.connect(port, host, () => {
      sock.write(`GET ${p} HTTP/1.1\r\nHost: ${host}:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
        `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let acc = Buffer.alloc(0), ready = false, handshook = false;
    const waiters = new Map(); let n = 0;
    const api = {
      send(method, params = {}) {
        const id = ++n;
        const payload = Buffer.from(JSON.stringify({ id, method, params }));
        const L = payload.length; let head;
        if (L < 126) head = Buffer.from([0x81, 0x80 | L]);
        else if (L < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 0xFE; head.writeUInt16BE(L, 2); }
        else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 0xFF; head.writeBigUInt64BE(BigInt(L), 2); }
        const mk = crypto.randomBytes(4); const body = Buffer.alloc(L);
        for (let i = 0; i < L; i++) body[i] = payload[i] ^ mk[i % 4];
        sock.write(Buffer.concat([head, mk, body]));
        return new Promise((res, rej) => {
          waiters.set(id, { res, rej });
          setTimeout(() => { if (waiters.has(id)) { waiters.delete(id); rej(new Error("timeout " + method)); } }, 20000);
        });
      },
      close() { try { sock.destroy(); } catch { } },
    };
    function pump() {
      for (;;) {
        if (acc.length < 2) return;
        const fin = (acc[0] & 0x80) !== 0, op = acc[0] & 0x0f;
        let len = acc[1] & 0x7f, off = 2;
        if (len === 126) { if (acc.length < 4) return; len = acc.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (acc.length < 10) return; len = Number(acc.readBigUInt64BE(2)); off = 10; }
        if (acc.length < off + len) return;
        const payload = acc.subarray(off, off + len); acc = acc.subarray(off + len);
        if (op === 1) {
          try {
            const msg = JSON.parse(payload.toString("utf8"));
            if (msg.id && waiters.has(msg.id)) { const w = waiters.get(msg.id); waiters.delete(msg.id); msg.error ? w.rej(new Error(JSON.stringify(msg.error))) : w.res(msg.result); }
          } catch { }
        } else if (op === 8) { sock.destroy(); }
      }
    }
    sock.on("data", d => {
      if (!handshook) {
        acc = Buffer.concat([acc, d]);
        const i = acc.indexOf("\r\n\r\n");
        if (i === -1) return;
        handshook = true; ready = true;
        acc = acc.subarray(i + 4);
        resolve(api);
      } else acc = Buffer.concat([acc, d]);
      pump();
    });
    sock.on("error", reject);
    setTimeout(() => { if (!ready) reject(new Error("ws handshake timeout")); }, 15000);
  });
}

(async () => {
  const port = 9333;
  const url = process.argv[2] || "http://127.0.0.1:3000/";
  const ud = path.join(os.tmpdir(), `edgecdp2-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  const child = spawn(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    `--remote-debugging-port=${port}`, "--remote-allow-origins=*", url], { stdio: "ignore", windowsHide: true });
  let out = {};
  try {
    let v = null;
    for (let i = 0; i < 40 && !v; i++) { await sleep(500); try { v = await httpJSON(port, "/json/version"); } catch { } }
    if (!v) throw new Error("no devtools endpoint");
    const list = await httpJSON(port, "/json/list");
    const page = list.find(t => t.type === "page") || list[0];
    console.log("target:", page.url);
    const c = await ws(page.webSocketDebuggerUrl);
    await c.send("Runtime.enable");
    // Wait for hydration: poll until the mark elements exist (or give up).
    let found = 0;
    for (let i = 0; i < 40; i++) {
      const chk = await c.send("Runtime.evaluate", { expression: `document.querySelectorAll('div[role="img"]').length + '|' + document.readyState`, returnByValue: true });
      const val = chk.result && chk.result.value;
      const n = parseInt(String(val).split("|")[0], 10) || 0;
      found = n;
      if (n >= 2) break;
      await sleep(500);
    }
    console.log("marks visible after hydration wait:", found);
    const expr = `(() => {
      const res = { marks: [] };
      document.querySelectorAll('div[role="img"]').forEach((d, i) => {
        const svg = d.querySelector('svg');
        const dr = d.getBoundingClientRect();
        const sr = svg ? svg.getBoundingClientRect() : null;
        const inFooter = !!d.closest('footer');
        let section = 'body';
        let el = d;
        while (el) { if (el.tagName === 'FOOTER') { section='footer'; break; } if (el.tagName === 'HEADER' || el.tagName==='NAV') { section='header'; break; } el = el.parentElement; }
        res.marks.push({
          idx: i, ariaLabel: d.getAttribute('aria-label'), section,
          divClass: d.className,
          divRect: { x: +dr.x.toFixed(1), y: +dr.y.toFixed(1), w: +dr.width.toFixed(2), h: +dr.height.toFixed(2) },
          svgRect: sr ? { x: +sr.x.toFixed(1), y: +sr.y.toFixed(1), w: +sr.width.toFixed(2), h: +sr.height.toFixed(2) } : null,
          divCS: (() => { const s=getComputedStyle(d); return { display:s.display, width:s.width, height:s.height, flex:s.flex, minWidth:s.minWidth, overflow:s.overflow }; })(),
          svgCS: svg ? (() => { const s=getComputedStyle(svg); return { width:s.width, height:s.height, display:s.display, visibility:s.visibility }; })() : null,
          svgAttrs: svg ? { w: svg.getAttribute('width'), h: svg.getAttribute('height'), viewBox: svg.getAttribute('viewBox'), style: svg.getAttribute('style') } : null,
          parentTag: d.parentElement ? d.parentElement.tagName : null,
          parentClass: d.parentElement ? d.parentElement.className : null,
          circleStroke: (() => { const c=d.querySelector('circle'); return c?c.getAttribute('stroke'):null; })(),
          pathFill: (() => { const p=d.querySelector('path'); return p?p.getAttribute('fill'):null; })(),
          maskFound: !!d.querySelector('mask'),
          treePathLen: (() => { const p=[...d.querySelectorAll('path')].find(p=>(p.getAttribute('d')||'').startsWith('M966 1732')); return p?p.getAttribute('d').length:0; })(),
        });
      });
      return res;
    })()`;
    out = await c.send("Runtime.evaluate", { expression: expr, returnByValue: true });
    out = out.result ? out.result.value : out;
    c.close();
  } finally {
    try { child.kill(); } catch { }
    try { execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" }); } catch { }
  }
  console.log(JSON.stringify(out, null, 2));
  fs.writeFileSync(path.join(OUT, "live-geometry.json"), JSON.stringify(out, null, 2));
  console.log("WROTE live-geometry.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
