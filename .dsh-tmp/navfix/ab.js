// DEFINITIVE before/after: measure the navbar mark's real local contrast across many video
// frames, comparing (A) the pre-fix render [brand green, no backing] and (B) the shipped fix.
//
// Method: for each frame, hide the mark to capture the true BACKDROP, and capture the mark
// to read its INK. Then compute per-pixel contrast between the mark's rendered ink and the
// backdrop pixel directly behind it. Controlled by env:
//   MODE=before  -> force backing off by removing the chip element + setting fill to brand
//   MODE=after   -> leave as shipped
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = Number(process.env.CDPPORT || 9240);
const URL_ = process.env.SITEURL || "http://127.0.0.1:3412/";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required",
  "--user-data-dir=" + path.join(OUT, "edgeprofileM" + PORT),
  `--remote-debugging-port=${PORT}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" });

// JS helpers injected into the page
const HIDE_ALL = `(()=>{document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]').forEach(s=>{s.style.visibility='hidden'});const c=document.querySelector('span.relative.inline-flex > span[aria-hidden="true"]');if(c)c.style.visibility='hidden';return 'ok'})()`;
const SHOW_ALL = `(()=>{document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]').forEach(s=>{s.style.visibility=''});const c=document.querySelector('span.relative.inline-flex > span[aria-hidden="true"]');if(c)c.style.visibility='';return 'ok'})()`;
// Remove the backing chip entirely (simulates the BEFORE state)
const STRIP_BACKING = `(()=>{const c=document.querySelector('span.relative.inline-flex > span[aria-hidden="true"]');if(c)c.remove();return 'ok'})()`;

(async () => {
  for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(500); } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const ws = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (m, p = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method: m, params: p })); });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.rej(new Error(JSON.stringify(m.error))) : q.res(m.result); } };
  await new Promise(r => (ws.onopen = r));
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: URL_ });
  await sleep(5000);

  const geom = await send("Runtime.evaluate", { expression: `(()=>{const s=document.querySelector('svg[viewBox="140.5 140.5 1651 1651"]');const r=s.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`, returnByValue: true });
  const m = geom.result.value;
  console.log(`mark box: x=${m.x} y=${m.y} ${m.w}x${m.h}`);

  const MODE = process.env.MODE || "after";
  if (MODE === "before") {
    await send("Runtime.evaluate", { expression: STRIP_BACKING, returnByValue: true });
    console.log("MODE=before -> backing chip removed to reproduce the pre-fix state");
  } else {
    console.log("MODE=after -> shipped state (backing chip present)");
  }

  const pairs = [];
  const N = Number(process.env.FRAMES || 14);
  for (let i = 0; i < N; i++) {
    await send("Runtime.evaluate", { expression: HIDE_ALL, returnByValue: true });
    await sleep(140);
    const b = await send("Page.captureScreenshot", { format: "png", clip: { x: m.x, y: m.y, width: m.w, height: m.h, scale: 4 } });
    const bp = path.join(OUT, `${MODE}_bg_${i}.png`);
    fs.writeFileSync(bp, Buffer.from(b.data, "base64"));

    await send("Runtime.evaluate", { expression: SHOW_ALL, returnByValue: true });
    await sleep(140);
    const f = await send("Page.captureScreenshot", { format: "png", clip: { x: m.x, y: m.y, width: m.w, height: m.h, scale: 4 } });
    const fp = path.join(OUT, `${MODE}_fg_${i}.png`);
    fs.writeFileSync(fp, Buffer.from(f.data, "base64"));
    pairs.push({ bp, fp });
  }

  // For each pixel: ink = the rendered mark pixel; backdrop = the same pixel with mark hidden.
  // Only evaluate pixels that are actually MARK INK (greenish) in the fg capture.
  const all = [];
  const backdropMeans = [];
  for (const { bp, fp } of pairs) {
    const b = loadPNG(bp), f = loadPNG(fp);
    let br = 0, bg2 = 0, bb = 0, bn = 0;
    for (let y = 0; y < f.H; y++) for (let x = 0; x < f.W; x++) {
      const o = y * f.stride + x * f.bpp;
      const ink = [f.out[o], f.out[o + 1], f.out[o + 2]];
      const bd = [b.out[o], b.out[o + 1], b.out[o + 2]];
      br += bd[0]; bg2 += bd[1]; bb += bd[2]; bn++;
      // mark ink = greenish (brand green) OR the chip's graphite (for "after", the chip is
      // the local backdrop, so we measure GREEN INK vs ITS ADJACENT CHIP/BACKDROP pixel)
      const greenish = Math.abs(ink[0] - 0x7d) < 60 && Math.abs(ink[1] - 0x8a) < 60 && Math.abs(ink[2] - 0x50) < 60 && ink[1] > ink[2];
      if (greenish) all.push({ ink, bd });
    }
    backdropMeans.push([br / bn, bg2 / bn, bb / bn].map(Math.round));
  }

  console.log(`\nsampled ${all.length} mark-ink pixels across ${pairs.length} frames`);
  const cs = all.map(({ ink, bd }) => contrast(ink, bd)).sort((a, b) => a - b);
  const q = p => cs[Math.floor(p * (cs.length - 1))];
  const below = cs.filter(v => v < 3).length / cs.length * 100;
  console.log(`\n=== ${MODE.toUpperCase()}: brand-green ink vs the pixel directly behind it ===`);
  console.log(`  min ${cs[0].toFixed(2)}:1   p5 ${q(0.05).toFixed(2)}:1   median ${q(0.5).toFixed(2)}:1   p95 ${q(0.95).toFixed(2)}:1   max ${cs[cs.length - 1].toFixed(2)}:1`);
  console.log(`  below 3:1 = ${below.toFixed(2)}%`);

  // mean local backdrop behind the mark, per frame
  console.log("\n  mean local backdrop behind mark, per frame:");
  backdropMeans.forEach((c, i) => console.log(`    frame ${String(i).padStart(2)}: ${hex(c)} lum ${lum(c).toFixed(3)}`));

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
