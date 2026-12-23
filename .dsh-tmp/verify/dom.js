// Definitive DOM/layout evidence from the live page using Edge's DevTools Protocol over WebSocket.
// Read-only against the target page (no navigation writes, no server control).
// Falls back to reporting if the CDP route is unavailable.
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http");
const { spawn, execFileSync } = require("child_process");

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function httpJSON(port, p) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port, path: p }, res => {
      let d = ""; res.on("data", c => d += c);
      res.on("end", () => { try { resolve(JSON.parse(d)); } catch (e) { reject(new Error("bad json: " + d.slice(0, 200))); } });
    }).on("error", reject);
  });
}

// Minimal WebSocket client (no deps): handshake + text frames.
const crypto = require("crypto"), net = require("net");
function wsConnect(url) {
  return new Promise((resolve, reject) => {
    const m = url.match(/^ws:\/\/([^:/]+):(\d+)(\/.*)$/);
    if (!m) return reject(new Error("bad ws url " + url));
    const [, host, port, p] = m;
    const key = crypto.randomBytes(16).toString("base64");
    const sock = net.connect(Number(port), host, () => {
      sock.write(`GET ${p} HTTP/1.1\r\nHost: ${host}:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), handshook = false;
    const handlers = new Map(); let idc = 0;
    const api = {
      send(method, params = {}) {
        const id = ++idc;
        const payload = JSON.stringify({ id, method, params });
        const data = Buffer.from(payload);
        const len = data.length;
        let header;
        if (len < 126) header = Buffer.from([0x81, 0x80 | len]);
        else if (len < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(len, 2); }
        else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(len), 2); }
        const mask = crypto.randomBytes(4);
        const masked = Buffer.alloc(len);
        for (let i = 0; i < len; i++) masked[i] = data[i] ^ mask[i % 4];
        sock.write(Buffer.concat([header, mask, masked]));
        return new Promise((res, rej) => { handlers.set(id, { res, rej }); setTimeout(() => { if (handlers.has(id)) { handlers.delete(id); rej(new Error("cdp timeout " + method)); } }, 30000); });
      },
      close() { try { sock.destroy(); } catch { } },
    };
    function processFrames() {
      while (true) {
        if (buf.length < 2) return;
        const b1 = buf[1]; let len = b1 & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + len) return;
        const payload = buf.subarray(off, off + len); buf = buf.subarray(off + len);
        if (b1 === 0x81 || (buf[0] & 0x0f) === 1) {
          try { const msg = JSON.parse(payload.toString("utf8")); if (msg.id && handlers.has(msg.id)) { const h = handlers.get(msg.id); handlers.delete(msg.id); msg.error ? h.rej(new Error(JSON.stringify(msg.error))) : h.res(msg.result); } } catch { }
        }
      }
    }
    sock.on("data", d => {
      if (!handshook) {
        buf = Buffer.concat([buf, d]);
        const idx = buf.indexOf("\r\n\r\n");
        if (idx === -1) return;
        handshook = true;
        buf = buf.subarray(idx + 4);
        resolve(api);
      } else { buf = Buffer.concat([buf, d]); }
      processFrames();
    });
    sock.on("error", reject);
  });
}

async function cdpEval(targetUrl, expression, { port = 9223 } = {}) {
  const ud = path.join(os.tmpdir(), `edgecdp-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  const child = spawn(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    `--remote-debugging-port=${port}`, "--remote-allow-origins=*", targetUrl], { stdio: "ignore", windowsHide: true });
  try {
    let ver = null;
    for (let i = 0; i < 40; i++) { await sleep(500); try { ver = await httpJSON(port, "/json/version"); break; } catch { } }
    if (!ver) throw new Error("devtools endpoint never came up on " + port);
    const list = await httpJSON(port, "/json/list");
    const page = list.find(t => t.type === "page") || list[0];
    if (!page) throw new Error("no page target");
    const ws = await wsConnect(page.webSocketDebuggerUrl);
    const r = await ws.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    ws.close();
    return r.result && r.result.value;
  } finally {
    try { child.kill(); } catch { }
    try { execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" }); } catch { }
  }
}

module.exports = { cdpEval };

if (require.main === module) {
  const url = process.argv[2] || "http://127.0.0.1:3000/";
  const expr = `(() => {
    const out = { url: location.href, title: document.title, marks: [] };
    const divs = [...document.querySelectorAll('div[role="img"]')];
    for (const d of divs) {
      const r = d.getBoundingClientRect();
      const svg = d.querySelector('svg');
      const sr = svg ? svg.getBoundingClientRect() : null;
      const cs = getComputedStyle(d);
      // find the section this mark belongs to
      const sec = d.closest('header,nav,footer') || d.closest('section');
      out.marks.push({
        label: d.getAttribute('aria-label'),
        inElement: sec ? sec.tagName : null,
        parentText: (d.parentElement && d.parentElement.textContent || '').trim().slice(0, 40),
        divRect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        svgRect: sr ? { x: Math.round(sr.x), y: Math.round(sr.y), w: Math.round(sr.width), h: Math.round(sr.height) } : null,
        svgViewBox: svg ? svg.getAttribute('viewBox') : null,
        svgW: svg ? svg.getAttribute('width') : null,
        svgH: svg ? svg.getAttribute('height') : null,
        divDisplay: cs.display, divWidth: cs.width, divHeight: cs.height,
        className: d.className,
        svgStyle: svg ? svg.getAttribute('style') : null,
        circleStroke: (() => { const c = d.querySelector('circle'); return c ? c.getAttribute('stroke') : null; })(),
        pathFill: (() => { const p = d.querySelector('path[d]'); return p ? p.getAttribute('fill') : null; })(),
        usesMask: !!d.querySelector('mask'),
        maskId: (() => { const m = d.querySelector('mask'); return m ? m.id : null; })(),
        reducedMotionRule: (() => { const st = d.querySelector('style'); return st ? /prefers-reduced-motion/.test(st.textContent) : false; })(),
      });
    }
    out.count = out.marks.length;
    return out;
  })()`;
  cdpEval(url, expr).then(r => {
    console.log(JSON.stringify(r, null, 2));
    fs.writeFileSync(path.join(OUT, "dom-evidence.json"), JSON.stringify(r, null, 2));
    console.log("WROTE dom-evidence.json");
  }).catch(e => { console.error("ERR", e.message); process.exit(1); });
}
