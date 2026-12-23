// Capture the navbar band across MANY video frames to get the true backdrop distribution,
// then evaluate candidate treatments mathematically.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
fs.mkdirSync(OUT, { recursive: true });
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9231;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required",
  "--user-data-dir=" + path.join(OUT, "edgeprofile"),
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
  await send("Page.navigate", { url: `http://127.0.0.1:${process.env.NAVPORT || 3411}/` });
  await sleep(5000);

  const info = await send("Runtime.evaluate", { expression: `(()=>{const s=document.querySelector('svg[viewBox="140.5 140.5 1651 1651"]');const r=s.getBoundingClientRect();const v=document.querySelector('video');return {x:r.x,y:r.y,w:r.width,h:r.height,hasVideo:!!v,paused:v?!!v.paused:null,src:v?v.currentSrc:null};})()`, returnByValue: true });
  console.log("navbar mark geometry:", JSON.stringify(info.result.value));
  const m = info.result.value;

  // Capture N frames of the navbar band; for each frame also hide the mark so we can see
  // the backdrop it sits on. We do it in two passes:
  //   pass A (with mark): measures ink
  //   pass B (mark hidden): measures the exact backdrop pixels
  const samples = [];
  const N = 12;
  for (let i = 0; i < N; i++) {
    // hide the mark
    await send("Runtime.evaluate", { expression: `(()=>{const s=document.querySelector('svg[viewBox="140.5 140.5 1651 1651"]');if(s){s.dataset.prev=s.style.visibility;s.style.visibility='hidden';}return 'ok'})()`, returnByValue: true });
    await sleep(120);
    const b = await send("Page.captureScreenshot", { format: "png", clip: { x: m.x, y: m.y, width: m.w, height: m.h, scale: 4 } });
    const bp = path.join(OUT, `bg_${i}.png`);
    fs.writeFileSync(bp, Buffer.from(b.data, "base64"));

    // restore
    await send("Runtime.evaluate", { expression: `(()=>{const s=document.querySelector('svg[viewBox="140.5 140.5 1651 1651"]');if(s){s.style.visibility=s.dataset.prev||'';}return 'ok'})()`, returnByValue: true });
    await sleep(120);
    const f = await send("Page.captureScreenshot", { format: "png", clip: { x: m.x, y: m.y, width: m.w, height: m.h, scale: 4 } });
    const fp = path.join(OUT, `fg_${i}.png`);
    fs.writeFileSync(fp, Buffer.from(f.data, "base64"));
    samples.push({ i, bg: bp, fg: fp });
  }
  console.log("captured", samples.length, "frame pairs");

  const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

  // Backdrop distribution across frames: mean color of the hidden-mark region.
  console.log("\n=== backdrop (mark hidden) per frame ===");
  const bgs = [];
  for (const s of samples) {
    const im = loadPNG(s.bg);
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) { const o = y * im.stride + x * im.bpp; r += im.out[o]; g += im.out[o + 1]; b += im.out[o + 2]; n++; }
    const mean = [r / n, g / n, b / n].map(Math.round);
    bgs.push(mean);
    console.log(`  frame ${String(s.i).padStart(2)}: mean backdrop ${hex(mean)}  lum ${lum(mean).toFixed(3)}`);
  }

  // Distribution of per-pixel backdrop luminance (interior, excluding the ring outline)
  const allLum = [];
  const allPix = [];
  for (const s of samples) {
    const im = loadPNG(s.bg);
    for (let y = 2; y < im.H - 2; y++) for (let x = 2; x < im.W - 2; x++) {
      const o = y * im.stride + x * im.bpp;
      const c = [im.out[o], im.out[o + 1], im.out[o + 2]];
      allPix.push(c); allLum.push(lum(c));
    }
  }
  allLum.sort((a, b) => a - b);
  const pct = p => allLum[Math.floor(p * (allLum.length - 1))];
  console.log("\n=== backdrop luminance distribution (all frames, all pixels behind mark) ===");
  console.log(`  n=${allLum.length}`);
  console.log(`  min ${allLum[0].toFixed(3)}  p5 ${pct(0.05).toFixed(3)}  p25 ${pct(0.25).toFixed(3)}  median ${pct(0.5).toFixed(3)}  p75 ${pct(0.75).toFixed(3)}  p95 ${pct(0.95).toFixed(3)}  max ${allLum[allLum.length - 1].toFixed(3)}`);

  // CURRENT: brand green vs those backdrops
  const BRAND = [0x7d, 0x8a, 0x50];
  const SAGE = [0xa4, 0xaa, 0x91];
  const IVORY = [0xf1, 0xee, 0xe5];
  console.log("\n=== contrast of candidate INK colors vs the measured backdrop distribution ===");
  for (const [nm, c] of [["brand #7d8a50", BRAND], ["sage #a4aa91", SAGE], ["ivory #f1eee5", IVORY]]) {
    const cs = allPix.map(p => contrast(c, p)).sort((a, b) => a - b);
    const cp = q => cs[Math.floor(q * (cs.length - 1))];
    const below3 = cs.filter(v => v < 3).length / cs.length * 100;
    console.log(`  ${nm.padEnd(16)} p5 ${cp(0.05).toFixed(2)}  median ${cp(0.5).toFixed(2)}  p95 ${cp(0.95).toFixed(2)}   below 3:1 = ${below3.toFixed(1)}%`);
  }

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
