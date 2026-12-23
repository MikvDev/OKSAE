// Reusable minimal CDP WebSocket client (RFC6455, no deps).
const crypto = require("crypto"), net = require("net"), http = require("http"), fs = require("fs"), os = require("os"), path = require("path");
const { spawn, execFileSync } = require("child_process");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

const sleep = ms => new Promise(r => setTimeout(r, ms));

function httpJSON(port, p) {
  return new Promise((res, rej) => {
    http.get({ host: "127.0.0.1", port, path: p }, r => {
      let d = ""; r.on("data", c => d += c);
      r.on("end", () => { try { res(JSON.parse(d)); } catch (e) { rej(new Error(d.slice(0, 160))); } });
    }).on("error", rej);
  });
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const m = url.match(/^ws:\/\/([^:/]+):(\d+)(\/.*)$/);
    if (!m) return reject(new Error("bad ws url"));
    const [, host, portS, p] = m, port = Number(portS);
    const key = crypto.randomBytes(16).toString("base64");
    const sock = net.connect(port, host, () => {
      sock.write(`GET ${p} HTTP/1.1\r\nHost: ${host}:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let acc = Buffer.alloc(0), handshook = false;
    const waiters = new Map(); let n = 0;
    const api = {
      send(method, params = {}) {
        const id = ++n;
        const payload = Buffer.from(JSON.stringify({ id, method, params }));
        const L = payload.length; let head;
        if (L < 126) head = Buffer.from([0x81, 0x80 | L]);
        else if (L < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 0xFE; head.writeUInt16BE(L, 2); }
        else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 0xFF; head.writeBigUInt64BE(BigInt(L), 2); }
        const mk = crypto.randomBytes(4), body = Buffer.alloc(L);
        for (let i = 0; i < L; i++) body[i] = payload[i] ^ mk[i % 4];
        sock.write(Buffer.concat([head, mk, body]));
        return new Promise((res, rej) => {
          waiters.set(id, { res, rej });
          setTimeout(() => { if (waiters.has(id)) { waiters.delete(id); rej(new Error("timeout " + method)); } }, 30000);
        });
      },
      close() { try { sock.destroy(); } catch { } },
    };
    function pump() {
      for (;;) {
        if (acc.length < 2) return;
        const op = acc[0] & 0x0f;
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
        } else if (op === 8) sock.destroy();
      }
    }
    sock.on("data", d => {
      if (!handshook) {
        acc = Buffer.concat([acc, d]);
        const i = acc.indexOf("\r\n\r\n");
        if (i === -1) return;
        handshook = true; acc = acc.subarray(i + 4); resolve(api);
      } else acc = Buffer.concat([acc, d]);
      pump();
    });
    sock.on("error", reject);
    setTimeout(() => { if (!handshook) reject(new Error("ws handshake timeout")); }, 15000);
  });
}

// Launch headless Edge with CDP, evaluate an expression, always clean up. Returns the value.
async function evaluate({ url, expression, port = 9333, waitFor = null, settleMs = 800 }) {
  const ud = path.join(os.tmpdir(), `edgecdp-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  const child = spawn(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    `--remote-debugging-port=${port}`, "--remote-allow-origins=*", url], { stdio: "ignore", windowsHide: true });
  try {
    let v = null;
    for (let i = 0; i < 50 && !v; i++) { await sleep(400); try { v = await httpJSON(port, "/json/version"); } catch { } }
    if (!v) throw new Error("devtools endpoint never came up");
    const list = await httpJSON(port, "/json/list");
    const page = list.find(t => t.type === "page") || list[0];
    const c = await connect(page.webSocketDebuggerUrl);
    try {
      await c.send("Runtime.enable");
      if (waitFor) {
        for (let i = 0; i < 40; i++) {
          const chk = await c.send("Runtime.evaluate", { expression: waitFor, returnByValue: true });
          const val = chk.result && chk.result.value;
          const num = typeof val === "number" ? val : parseInt(String(val), 10) || 0;
          if (num > 0) break;
          await sleep(400);
        }
      }
      await sleep(settleMs);
      const r = await c.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      return r.result ? r.result.value : null;
    } finally { c.close(); }
  } finally {
    try { child.kill(); } catch { }
    try { execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" }); } catch { }
  }
}

module.exports = { connect, evaluate, httpJSON, sleep };
