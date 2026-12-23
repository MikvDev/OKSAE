// Capture the LIVE site with the footer in view, then measure both marks.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// Two shots: (a) top of page -> navbar; (b) page scrolled to bottom -> footer.
// Headless screenshot of a scrolled page: use a tall window so the whole doc fits,
// rendering the live URL (so real CSS/layout applies).
const url = "http://127.0.0.1:3411/";

function shot(name, w, h) {
  const png = path.join(OUT, name + ".png");
  execFileSync(EDGE, [
    "--headless=new", "--no-sandbox", "--disable-gpu",
    "--user-data-dir=" + path.join(OUT, "edgeprofile4"),
    `--screenshot=${png}`, `--window-size=${w},${h}`, "--hide-scrollbars",
    "--virtual-time-budget=6000",
    url,
  ], { stdio: "ignore" });
  return png;
}

const png = shot("live_tall", 1440, 5200);
const im = loadPNG(png);
console.log("live tall render:", im.W + "x" + im.H, fs.statSync(png).size, "bytes");

const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const isBrand = c => Math.abs(c[0] - 0x7d) <= 8 && Math.abs(c[1] - 0x8a) <= 8 && Math.abs(c[2] - 0x50) <= 8;

const byY = new Map();
for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) if (isBrand(px(x, y))) {
  if (!byY.has(y)) byY.set(y, []); byY.get(y).push(x);
}
const ys = [...byY.keys()].sort((a, b) => a - b);
const clusters = [];
let cur = null;
for (const y of ys) { if (cur && y - cur.end <= 12) cur.end = y; else { cur = { start: y, end: y }; clusters.push(cur); } }

const IVORY = [0xf1, 0xee, 0xe5], GRAPHITE = [0x22, 0x27, 0x22], BRAND = [0x7d, 0x8a, 0x50], SAGE = [0xa4, 0xaa, 0x91];
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return +((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2); };

console.log("\n=== marks found in LIVE page render ===");
clusters.forEach((c, i) => {
  let mnX = 1e9, mxX = -1, n = 0;
  for (let y = c.start; y <= c.end; y++) for (const x of byY.get(y) || []) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; }
  const w = mxX - mnX + 1, h = c.end - c.start + 1;
  // background immediately above-left of the mark
  const bgs = [];
  for (let x = mnX - 40; x < mnX - 5; x += 2) bgs.push(px(x, c.start + Math.round(h / 2)));
  const bgc = new Map(); for (const c2 of bgs) { const k = c2.join(","); bgc.set(k, (bgc.get(k) || 0) + 1); }
  const bg = [...bgc.entries()].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
  console.log(`\n  mark ${i + 1}: y ${c.start}..${c.end}  x ${mnX}..${mxX}  => rendered ${w}x${h} px`);
  console.log(`     exact-#7d8a50 pixel count: ${n}`);
  console.log(`     neighbouring background: ${hex(bg)}`);
  console.log(`     contrast brand #7d8a50 vs that background: ${contrast(BRAND, bg)}:1`);
  const guesses = [["ivory", IVORY], ["graphite", GRAPHITE]];
  const best = guesses.map(([nm, c3]) => [nm, Math.abs(c3[0] - bg[0]) + Math.abs(c3[1] - bg[1]) + Math.abs(c3[2] - bg[2])]).sort((a, b) => a[1] - b[1])[0];
  console.log(`     closest known token: ${best[0]} (delta ${best[1]})`);
});

console.log("\n=== contrast table (brand vs sage) ===");
console.log(`  #7d8a50 on ivory   : ${contrast(BRAND, IVORY)}:1`);
console.log(`  #7d8a50 on graphite: ${contrast(BRAND, GRAPHITE)}:1`);
console.log(`  #a4aa91 on ivory   : ${contrast(SAGE, IVORY)}:1  <- would FAIL if currentColor inherited`);
console.log(`  #a4aa91 on graphite: ${contrast(SAGE, GRAPHITE)}:1`);
