// The navbar mark sits on the liquid-glass surface. Sample the REAL backdrop immediately
// around the mark (not inside the clip, which is mostly mark) on the live page.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9225;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return +((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2); };

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileCDP4"),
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
  await send("Page.navigate", { url: "http://127.0.0.1:3411/" });
  await sleep(4500);
  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});'ok'`, returnByValue: true });
  await sleep(600);

  // Wide clip covering the navbar mark and its glass backdrop (document coords).
  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: 420, height: 110, scale: 4 } });
  const p = path.join(OUT, "nav_context.png");
  fs.writeFileSync(p, Buffer.from(r.data, "base64"));

  const im = loadPNG(p);
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
  console.log(`nav context ${im.W}x${im.H} @4x (mark at css 85,34 28x28 -> device ${85 * 4},${34 * 4})`);

  // Sample backdrop samples: same rows as the mark, at x well left/right of the mark but
  // still inside the glass pill (pill spans roughly x 20..1380 css).
  const samples = [];
  for (const cssY of [34, 42, 50, 58]) {
    for (const cssX of [45, 60, 75, 130, 145, 160, 700, 1200]) samples.push([cssX, cssY]);
  }
  const counts = new Map();
  for (const [cx, cy] of samples) {
    const c = px(Math.round(cx * 4), Math.round(cy * 4));
    const k = c.join(","); counts.set(k, (counts.get(k) || 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  console.log("\nbackdrop colors sampled around the navbar mark (device-sampled):");
  for (const [k, n] of top) { const c = k.split(",").map(Number); console.log(`   ${hex(c)}  x${n}   contrast vs #7d8a50 = ${contrast([0x7d,0x8a,0x50], c)}:1`); }

  // Darkest and lightest sample = worst/best case
  const all = top.map(([k]) => k.split(",").map(Number));
  const worst = all.reduce((a, b) => contrast([0x7d, 0x8a, 0x50], a) < contrast([0x7d, 0x8a, 0x50], b) ? a : b);
  const best = all.reduce((a, b) => contrast([0x7d, 0x8a, 0x50], a) > contrast([0x7d, 0x8a, 0x50], b) ? a : b);
  console.log(`\n  worst-case backdrop ${hex(worst)} -> ${contrast([0x7d,0x8a,0x50], worst)}:1`);
  console.log(`  best-case  backdrop ${hex(best)} -> ${contrast([0x7d,0x8a,0x50], best)}:1`);

  // Also compute what the OLD color (sage) would give on the same backdrop.
  console.log("\n  (for comparison) sage #a4aa91 on the same backdrop:");
  for (const [k, n] of top.slice(0, 4)) { const c = k.split(",").map(Number); console.log(`     ${hex(c)} -> ${contrast([0xa4,0xaa,0x91], c)}:1`); }

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
