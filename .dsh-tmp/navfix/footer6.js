// Simplest robust approach: capture the WHOLE document at full height (captureBeyondViewport,
// no clip), then SCAN for the footer mark's green ink and measure its local background.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9274;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

const udd = path.join(os.tmpdir(), "oksafe-edge-f5-" + Date.now());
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
  // Emulate a tall viewport so the whole doc lays out without scrolling weirdness.
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 4200, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:3412/" });
  await sleep(6000);
  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});'ok'`, returnByValue: true });
  await sleep(500);

  const g = await send("Runtime.evaluate", { expression: `(()=>{const f=document.querySelector('footer');const s=f.querySelector('svg[viewBox="140.5 140.5 1651 1651"]');const r=s.getBoundingClientRect();const fr=f.getBoundingClientRect();return {mark:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],footer:[Math.round(fr.x),Math.round(fr.y),Math.round(fr.width),Math.round(fr.height)],docH:document.documentElement.scrollHeight,innerH:innerHeight};})()`, returnByValue: true });
  console.log("geometry:", JSON.stringify(g.result.value));
  const mm = g.result.value.mark;

  const shot = await send("Page.captureScreenshot", { format: "png" });
  const fp = path.join(OUT, "doc_tall.png");
  fs.writeFileSync(fp, Buffer.from(shot.data, "base64"));
  const im = loadPNG(fp);
  console.log(`screenshot ${im.W}x${im.H}`);
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };

  const X0 = Math.max(0, mm[0] - 6), Y0 = Math.max(0, mm[1] - 6);
  const X1 = Math.min(im.W, mm[0] + mm[2] + 6), Y1 = Math.min(im.H, mm[1] + mm[3] + 6);
  console.log(`\nASCII x ${X0}..${X1}, y ${Y0}..${Y1}`);
  for (let y = Y0; y < Y1; y++) {
    let line = "";
    for (let x = X0; x < X1; x++) {
      const c = px(x, y);
      const green = Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2];
      const dark = c[0] < 70 && c[1] < 70 && c[2] < 70;
      const ivory = c[0] > 175 && c[1] > 175 && c[2] > 165;
      line += green ? "G" : ivory ? "#" : dark ? "." : "+";
    }
    console.log("  " + line);
  }

  let green = 0; const cnt = new Map();
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const c = px(x, y); const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
    if (Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2]) green++;
  }
  const entries = [...cnt.entries()].map(([k, n]) => [k.split(",").map(Number), n]);
  const bg = entries.filter(([c]) => !(Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45)).sort((a, b) => b[1] - a[1]);
  console.log(`\ngreen ink px ${green}`);
  for (const [c, n] of bg.slice(0, 4)) console.log(`  bg ${hex(c)} x${n} contrast(brand)=${contrast([0x7d,0x8a,0x50], c).toFixed(2)}:1`);
  if (bg.length) console.log(`\n=== FOOTER (shipped): brand #7d8a50 vs local bg ${hex(bg[0][0])} = ${contrast([0x7d,0x8a,0x50], bg[0][0]).toFixed(2)}:1 ===`);

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
