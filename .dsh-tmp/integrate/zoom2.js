// Fix: use DOCUMENT-relative coords (rect + scrollY) for the clip, and scroll to the footer.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9224;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileCDP3"),
  `--remote-debugging-port=${PORT}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" });

(async () => {
  for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(500); } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list.find(t => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (m, p = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method: m, params: p })); });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.rej(new Error(JSON.stringify(m.error))) : q.res(m.result); } };
  await new Promise(r => (ws.onopen = r));
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:3411/" });
  await sleep(4500);
  // Finish all animations (draw-on) so the final artwork is painted.
  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});'ok'`, returnByValue: true });
  await sleep(800);

  const info = await send("Runtime.evaluate", { expression: `(()=>{const o=[];document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]').forEach(s=>{const r=s.getBoundingClientRect();o.push({x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height,footer:!!s.closest('footer')})});return {marks:o,docH:document.documentElement.scrollHeight,scrollY};})()`, returnByValue: true });
  console.log("doc geometry:", JSON.stringify(info.result.value));

  async function clipShot(name, box) {
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: box.x, y: box.y, width: box.w, height: box.h, scale: 6 } });
    const p = path.join(OUT, name + ".png");
    fs.writeFileSync(p, Buffer.from(r.data, "base64"));
    return p;
  }

  const marks = info.result.value.marks;
  const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
  function report(label, p) {
    const im = loadPNG(p);
    const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
    const cnt = new Map(); let n = 0, mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1;
    for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
      const c = px(x, y); const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
      if (Math.abs(c[0] - 0x7d) < 32 && Math.abs(c[1] - 0x8a) < 32 && Math.abs(c[2] - 0x50) < 32 && c[1] > c[2]) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y; }
    }
    console.log(`\n=== ${label} (${im.W}x${im.H} @6x) ===`);
    console.log("  top colors:", [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => hex(k.split(",").map(Number)) + "x" + v).join(" "));
    console.log(`  brand px=${n}`);
    if (n) console.log(`  brand bbox ${(mnX / 6).toFixed(1)},${(mnY / 6).toFixed(1)} .. ${(mxX / 6).toFixed(1)},${(mxY / 6).toFixed(1)} css px within clip`);
    console.log("  ASCII (brand=G, ivory=#, dark=.):");
    for (let y = 0; y < im.H; y += 8) {
      let line = "";
      for (let x = 0; x < im.W; x += 6) {
        const c = px(x, y);
        const green = Math.abs(c[0] - 0x7d) < 50 && Math.abs(c[1] - 0x8a) < 50 && Math.abs(c[2] - 0x50) < 50 && c[1] > c[2];
        const ivory = c[0] > 175 && c[1] > 175 && c[2] > 165;
        const dark = c[0] < 70 && c[1] < 70 && c[2] < 70;
        line += green ? "G" : ivory ? "#" : dark ? "." : "+";
      }
      console.log("    " + line);
    }
  }

  for (const [i, m] of marks.entries()) {
    const box = { x: Math.max(0, m.x - 8), y: Math.max(0, m.y - 8), w: m.w + 16, h: m.h + 16 };
    const p = await clipShot("final_mark" + i + (m.footer ? "_footer" : "_nav"), box);
    report((m.footer ? "FOOTER" : "NAVBAR") + " mark @doc(" + Math.round(m.x) + "," + Math.round(m.y) + ")", p);
  }

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
