// The approach that WORKED earlier (zoom2.js): captureBeyondViewport + doc-coord clip taken
// from the element rect at scrollY=0. Reuse exactly that, for BOTH marks, on port 3412.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9280;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

const udd = path.join(os.tmpdir(), "oksafe-edge-final-" + Date.now());
const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required", "--user-data-dir=" + udd,
  `--remote-debugging-port=${PORT}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" });

(async () => {
  for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(500); } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const ws = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (m, p = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method: m, params: p })); });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.rej(new Error(JSON.stringify(m.error))) : q.res(m.result); } };
  await new Promise(r => (ws.onopen = r));
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:3412/" });
  await sleep(6000);
  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});window.scrollTo(0,0);'ok'`, returnByValue: true });
  await sleep(600);

  const info = await send("Runtime.evaluate", { expression: `(()=>{const o=[];document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]').forEach(s=>{const r=s.getBoundingClientRect();o.push({x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height,footer:!!s.closest('footer')})});return {marks:o,docH:document.documentElement.scrollHeight,scrollY};})()`, returnByValue: true });
  console.log("geometry:", JSON.stringify(info.result.value.marks), "docH:", info.result.value.docH);

  for (const [i, m] of info.result.value.marks.entries()) {
    const b = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: Math.max(0, m.x - 4), y: Math.max(0, m.y - 4), width: m.w + 8, height: m.h + 8, scale: 8 } });
    const fp = path.join(OUT, `shipped_${m.footer ? "footer" : "nav"}.png`);
    fs.writeFileSync(fp, Buffer.from(b.data, "base64"));
    const im = loadPNG(fp);
    const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
    let green = 0; const cnt = new Map();
    for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
      const c = px(x, y); const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
      if (Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2]) green++;
    }
    const entries = [...cnt.entries()].map(([k, n]) => [k.split(",").map(Number), n]);
    const bg = entries.filter(([c]) => !(Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45)).sort((a, b2) => b2[1] - a[1]);
    console.log(`\n=== ${m.footer ? "FOOTER" : "NAVBAR"} mark @doc(${Math.round(m.x)},${Math.round(m.y)}) crop ${im.W}x${im.H} ===`);
    console.log(`  green ink px ${green}`);
    if (bg.length) {
      for (const [c, n] of bg.slice(0, 3)) console.log(`  local bg ${hex(c)} x${n} lum ${lum(c).toFixed(4)} -> contrast(brand)=${contrast([0x7d,0x8a,0x50], c).toFixed(2)}:1`);
      console.log(`  => modal local contrast = ${contrast([0x7d,0x8a,0x50], bg[0][0]).toFixed(2)}:1`);
    }
  }

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
