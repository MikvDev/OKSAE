// Broaden the measurement: the WHOLE navbar band, and specifically the bright extremes,
// to make sure a light ink color can't fail somewhere in the video.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9232;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required",
  "--user-data-dir=" + path.join(OUT, "edgeprofile2"),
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
  await sleep(5000);

  // Hide BOTH marks so the whole navbar band is pure backdrop.
  await send("Runtime.evaluate", { expression: `(()=>{document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]').forEach(s=>s.style.visibility='hidden');return 'ok'})()`, returnByValue: true });
  await sleep(300);

  // Capture the full navbar band across frames.
  const NAVBAND = { x: 20, y: 20, width: 1400, height: 72 };
  const allPix = [];
  const N = 20;
  for (let i = 0; i < N; i++) {
    const b = await send("Page.captureScreenshot", { format: "png", clip: { ...NAVBAND, scale: 2 } });
    const p = path.join(OUT, `band_${i}.png`);
    fs.writeFileSync(p, Buffer.from(b.data, "base64"));
    const im = loadPNG(p);
    for (let y = 0; y < im.H; y += 2) for (let x = 0; x < im.W; x += 2) {
      const o = y * im.stride + x * im.bpp;
      allPix.push([im.out[o], im.out[o + 1], im.out[o + 2]]);
    }
    await sleep(200);
  }
  console.log(`captured ${N} full-navbar-band frames, ${allPix.length} backdrop pixels`);

  const lums = allPix.map(lum).sort((a, b) => a - b);
  const pct = q => lums[Math.floor(q * (lums.length - 1))];
  console.log(`\n=== full navbar band backdrop luminance ===`);
  console.log(`  min ${lums[0].toFixed(3)}  p5 ${pct(0.05).toFixed(3)}  median ${pct(0.5).toFixed(3)}  p95 ${pct(0.95).toFixed(3)}  p99 ${pct(0.99).toFixed(3)}  max ${lums[lums.length - 1].toFixed(3)}`);

  // brightest backdrop pixel found
  const brightest = allPix.reduce((a, b) => lum(a) > lum(b) ? a : b);
  const darkest = allPix.reduce((a, b) => lum(a) < lum(b) ? a : b);
  console.log(`  brightest pixel ${hex(brightest)} (lum ${lum(brightest).toFixed(3)})`);
  console.log(`  darkest   pixel ${hex(darkest)} (lum ${lum(darkest).toFixed(3)})`);

  console.log("\n=== candidate ink vs FULL band backdrop distribution ===");
  const cands = [
    ["brand #7d8a50", [0x7d, 0x8a, 0x50]],
    ["sage #a4aa91", [0xa4, 0xaa, 0x91]],
    ["ivory #f1eee5", [0xf1, 0xee, 0xe5]],
  ];
  for (const [nm, c] of cands) {
    const cs = allPix.map(p => contrast(c, p)).sort((a, b) => a - b);
    const cq = q => cs[Math.floor(q * (cs.length - 1))];
    const below = cs.filter(v => v < 3).length / cs.length * 100;
    console.log(`  ${nm.padEnd(15)} p5 ${cq(0.05).toFixed(2)}  median ${cq(0.5).toFixed(2)}  p95 ${cq(0.95).toFixed(2)}  MIN ${cs[0].toFixed(2)}  below 3:1 = ${below.toFixed(2)}%`);
  }

  // What about a dark-ink option on the bright end? check a graphite ink.
  console.log("\n=== also: graphite #222722 ink (for completeness) ===");
  for (const [nm, c] of [["graphite #222722", [0x22, 0x27, 0x22]]]) {
    const cs = allPix.map(p => contrast(c, p)).sort((a, b) => a - b);
    const cq = q => cs[Math.floor(q * (cs.length - 1))];
    const below = cs.filter(v => v < 3).length / cs.length * 100;
    console.log(`  ${nm.padEnd(15)} p5 ${cq(0.05).toFixed(2)}  median ${cq(0.5).toFixed(2)}  p95 ${cq(0.95).toFixed(2)}  MIN ${cs[0].toFixed(2)}  below 3:1 = ${below.toFixed(2)}%`);
  }

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
