// Find the true document height and locate the footer mark by scanning the whole doc.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// Ask the page how tall it is, via a dump-dom trick is unreliable; instead render very tall
// and find where content actually ends (last row that is not uniform background).
const TALL = 9000;
const png = path.join(OUT, "live_9000.png");
execFileSync(EDGE, [
  "--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofile5"),
  `--screenshot=${png}`, `--window-size=1440,${TALL}`, "--hide-scrollbars",
  "--virtual-time-budget=8000", "http://127.0.0.1:3411/",
], { stdio: "ignore" });

const im = loadPNG(png);
console.log("render:", im.W + "x" + im.H, fs.statSync(png).size, "bytes");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

// classify each row by its dominant color across the width
console.log("\n=== row bands by dominant color (sampled every 4 rows) ===");
let prev = null, bandStart = 0;
const bands = [];
for (let y = 0; y < im.H; y += 2) {
  const cnt = new Map();
  for (let x = 0; x < im.W; x += 16) { const k = px(x, y).join(","); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const top = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0];
  if (top !== prev) {
    if (prev !== null) bands.push({ c: prev, start: bandStart, end: y - 1 });
    prev = top; bandStart = y;
  }
}
bands.push({ c: prev, start: bandStart, end: im.H - 1 });
for (const b of bands) {
  if (b.end - b.start < 4) continue;
  console.log(`  y ${String(b.start).padStart(4)}..${String(b.end).padStart(4)}  dominant ${hex(b.c.split(",").map(Number))}  (h=${b.end - b.start + 1})`);
}

// brand ink map over the whole tall render
const isBrand = c => Math.abs(c[0] - 0x7d) <= 8 && Math.abs(c[1] - 0x8a) <= 8 && Math.abs(c[2] - 0x50) <= 8;
const byY = new Map();
for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) if (isBrand(px(x, y))) {
  if (!byY.has(y)) byY.set(y, []); byY.get(y).push(x);
}
const ys = [...byY.keys()].sort((a, b) => a - b);
const clusters = [];
let cur = null;
for (const y of ys) { if (cur && y - cur.end <= 14) cur.end = y; else { cur = { start: y, end: y }; clusters.push(cur); } }
console.log("\n=== exact #7d8a50 ink clusters (live page) ===");
clusters.forEach((c, i) => {
  let mnX = 1e9, mxX = -1, n = 0;
  for (let y = c.start; y <= c.end; y++) for (const x of byY.get(y) || []) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; }
  console.log(`  #${i + 1}: y ${c.start}..${c.end} (h=${c.end - c.start + 1})  x ${mnX}..${mxX} (w=${mxX - mnX + 1})  px=${n}`);
});
