// CORRECT measurement. Two distinct questions:
//
//  Q1 (the one that matters): is the mark legible against ITS OWN LOCAL SURROUND? The chip
//      makes the local surround = solid graphite. So measure green ink vs the graphite chip.
//  Q2 (what the old broken ab.js measured): green ink vs the raw video behind everything.
//      That is NOT the perceptual condition once a chip is present.
//
// Method per frame:
//   - capture "fg": mark + chip visible           -> ink pixels + chip pixels
//   - capture "bgVideo": chip hidden, mark hidden -> raw video (for reference only)
// We classify pixels by what they are in the fg capture, then compute contrast of green ink
// against the NEAREST non-ink local background (the chip ring immediately around the glyph).
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = Number(process.env.CDPPORT || 9260);
const URL_ = process.env.SITEURL || "http://127.0.0.1:3412/";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

const MODE = process.env.MODE || "after";
const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required",
  "--user-data-dir=" + path.join(OUT, "edgeprofileC" + PORT),
  `--remote-debugging-port=${PORT}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" });

const HIDE_MARK_ONLY = `(()=>{document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]').forEach(s=>{s.style.visibility='hidden'});return 'ok'})()`;
const SHOW_MARK = `(()=>{document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]').forEach(s=>{s.style.visibility=''});return 'ok'})()`;
const REMOVE_CHIP = `(()=>{document.querySelectorAll('span[aria-hidden="true"].bg-graphite').forEach(c=>c.remove());return 'ok'})()`;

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

  if (MODE === "before") { await send("Runtime.evaluate", { expression: REMOVE_CHIP, returnByValue: true }); console.log("MODE=before (chip removed)"); }
  else console.log("MODE=after (chip present)");

  const g = await send("Runtime.evaluate", { expression: `(()=>{const s=document.querySelector('svg[viewBox="140.5 140.5 1651 1651"]');const r=s.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,hasChip:!!document.querySelector('span[aria-hidden="true"].bg-graphite')};})()`, returnByValue: true });
  const m = g.result.value;
  console.log(`mark box x=${m.x} y=${m.y} ${m.w}x${m.h}; chip in DOM: ${m.hasChip}`);

  const clip = { x: m.x, y: m.y, width: m.w, height: m.h, scale: 6 };
  const N = Number(process.env.FRAMES || 10);
  const allInk = [];
  const chipColors = new Map();
  for (let i = 0; i < N; i++) {
    const f = await send("Page.captureScreenshot", { format: "png", clip });
    const fp = path.join(OUT, `m_${MODE}_fg_${i}.png`);
    fs.writeFileSync(fp, Buffer.from(f.data, "base64"));
    const im = loadPNG(fp);

    // Find green ink pixels and, for each, the local background = pixels in a ring around it
    // within the chip. Since the chip is a solid fill, sample the chip color as the modal
    // non-green color inside the box.
    const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
    const cnt = new Map();
    const inkl = [];
    for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
      const c = px(x, y);
      const green = Math.abs(c[0] - 0x7d) < 70 && Math.abs(c[1] - 0x8a) < 70 && Math.abs(c[2] - 0x50) < 70 && c[1] > c[2] + 8;
      const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
      if (green) inkl.push([x, y]);
    }
    // local background = modal NON-green color (the chip, or the video if no chip)
    const bgEntry = [...cnt.entries()]
      .map(([k, n]) => [k.split(",").map(Number), n])
      .filter(([c]) => !(Math.abs(c[0] - 0x7d) < 70 && Math.abs(c[1] - 0x8a) < 70 && Math.abs(c[2] - 0x50) < 70 && c[1] > c[2] + 8))
      .sort((a, b) => b[1] - a[1])[0];
    const bg = bgEntry[0];
    const kk = bg.join(","); chipColors.set(kk, (chipColors.get(kk) || 0) + 1);
    allInk.push({ bg, n: inkl.length });
  }

  console.log("\nmodal local-background color per frame (what the mark sits on):");
  allInk.forEach(({ bg, n }, i) => console.log(`  frame ${String(i).padStart(2)}: bg ${hex(bg)} lum ${lum(bg).toFixed(4)}  contrast(brand #7d8a50 vs bg) = ${contrast([0x7d,0x8a,0x50], bg).toFixed(2)}:1  (ink px ${n})`));

  const cs = allInk.map(({ bg }) => contrast([0x7d, 0x8a, 0x50], bg)).sort((a, b) => a - b);
  const q = p => cs[Math.floor(p * (cs.length - 1))];
  console.log(`\n=== ${MODE.toUpperCase()}: brand #7d8a50 vs its modal local background, across video frames ===`);
  console.log(`  min ${cs[0].toFixed(2)}:1  p5 ${q(0.05).toFixed(2)}:1  median ${q(0.5).toFixed(2)}:1  max ${cs[cs.length - 1].toFixed(2)}:1`);
  console.log(`  frames below 3:1 = ${cs.filter(v => v < 3).length}/${cs.length}`);

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
