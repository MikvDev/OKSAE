// DEFINITIVE: crop the navbar mark exactly and classify EVERY pixel, then compute the contrast
// that a viewer actually experiences. Also produce an ASCII map so the geometry is unambiguous.
const fs = require("fs"), path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum, ratio } = require("./inksweep.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const BRAND = [125, 138, 80], GRAPH = [34, 39, 34];
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
const hex = (c) => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");

const png = process.argv[2];
const cx = +process.argv[3], cy = +process.argv[4], half = +(process.argv[5] || 18);

const img = loadPNG(png);
const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
const x0 = Math.round(cx - half), x1 = Math.round(cx + half), y0 = Math.round(cy - half), y1 = Math.round(cy + half);

console.log(`crop ${x0},${y0} .. ${x1},${y1}  (${x1 - x0 + 1}x${y1 - y0 + 1}) of ${img.W}x${img.H}`);

// classify: I=ink(brand green), D=disc(graphite), G=glass(other bright), .=other
const cls = (c) => {
  if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25) return "I";
  if (d(c, GRAPH) < 22) return "D";
  if (lum(...c) > 0.15) return "G";
  return ".";
};
console.log("\nclassification map (I=ink green, D=graphite disc, G=bright glass, .=dark other):");
for (let y = y0; y <= y1; y++) {
  let line = "";
  for (let x = x0; x <= x1; x++) line += cls(px(x, y));
  console.log("  " + line);
}

// counts and the true contrast for ink over disc and ink over glass
const counts = { I: 0, D: 0, G: 0, ".": 0 };
const inkL = [], discL = [], glassL = [];
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
  const c = px(x, y), k = cls(c);
  counts[k]++;
  if (k === "I") inkL.push(lum(...c));
  if (k === "D") discL.push(lum(...c));
  if (k === "G") glassL.push(lum(...c));
}
const med = (a) => { const s = [...a].sort((p, q) => p - q); return s.length ? s[Math.floor(s.length / 2)] : null; };
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
console.log("\ncounts:", JSON.stringify(counts));
console.log(`ink   lum: median=${med(inkL)?.toFixed(4)} mean=${mean(inkL)?.toFixed(4)}`);
console.log(`disc  lum: median=${med(discL)?.toFixed(4)} mean=${mean(discL)?.toFixed(4)}`);
console.log(`glass lum: median=${med(glassL)?.toFixed(4)} mean=${mean(glassL)?.toFixed(4)}`);

console.log("\n=== CONTRAST ===");
console.log(`ink vs DISC  (median/median) = ${ratio(med(inkL), med(discL)).toFixed(3)}:1`);
console.log(`ink vs DISC  (mean/mean)     = ${ratio(mean(inkL), mean(discL)).toFixed(3)}:1`);
console.log(`ink vs GLASS (median/median) = ${ratio(med(inkL), med(glassL)).toFixed(3)}:1`);
console.log(`design intent (pure colors)  = ${ratio(lum(...BRAND), lum(...GRAPH)).toFixed(3)}:1`);

// What fraction of INK pixels have the disc (not glass) as their nearest background?
let inkNearDisc = 0, inkNearGlass = 0;
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
  if (cls(px(x, y)) !== "I") continue;
  let nd = 0, ng = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!dx && !dy) continue;
    const nx = x + dx, ny = y + dy;
    if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue;
    const k = cls(px(nx, ny));
    if (k === "D") nd++; else if (k === "G") ng++;
  }
  if (nd > ng) inkNearDisc++; else if (ng > nd) inkNearGlass++;
}
console.log(`\nink pixels whose local background is DISC: ${inkNearDisc}`);
console.log(`ink pixels whose local background is GLASS: ${inkNearGlass}`);
