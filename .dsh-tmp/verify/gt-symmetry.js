// Independent symmetry + orientation analysis of the source mask, to adjudicate the
// disagreement between task-1's brief (8-fold rotational) and lead's correction (mirror-symmetric).
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const THR = 128, N = 512;

const img = loadPNG(SRC); const { W, H, bpp, stride, out } = img;
const bb = { x0: 149, y0: 149, x1: 1898, y1: 1898 };
const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;

// high-res normalized mask centered on bbox center, padded so rotation doesn't clip
const g = new Uint8Array(N * N);
let ink = 0;
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const sx = bb.x0 + Math.floor(((x + 0.5) * bw) / N);
  const sy = bb.y0 + Math.floor(((y + 0.5) * bh) / N);
  const v = out[sy * stride + sx * bpp + 3] >= THR ? 1 : 0;
  g[y * N + x] = v; ink += v;
}
function iou(a, b) { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] & b[k]) i++; if (a[k] | b[k]) u++; } return u ? i / u : 0; }
function transform(m, fn) {
  const o = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = fn(x, y);
    if (p && p[0] >= 0 && p[0] < N && p[1] >= 0 && p[1] < N) o[y * N + x] = m[p[1] * N + p[0]];
  }
  return o;
}
const C = (N - 1) / 2;
const rot = (deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return transform(g, (x, y) => { const dx = x - C, dy = y - C; return [Math.round(c * dx - s * dy + C), Math.round(s * dx + c * dy + C)]; }); };

const res = {};
res.identity = iou(g, g);
res.mirrorX = iou(g, transform(g, (x, y) => [N - 1 - x, y]));
res.mirrorY = iou(g, transform(g, (x, y) => [x, N - 1 - y]));
res.rot90 = iou(g, rot(90));
res.rot180 = iou(g, rot(180));
res.rot45 = iou(g, rot(45));
res.rot22_5 = iou(g, rot(22.5));
res.rot11_25 = iou(g, rot(11.25));
// Mirror about the main diagonal (transpose) == reflection across the 45deg line
res.mirrorDiag = iou(g, transform(g, (x, y) => [y, x]));
res.mirrorAntiDiag = iou(g, transform(g, (x, y) => [N - 1 - y, N - 1 - x]));

console.log("=== SELF-SIMILARITY IoU (N=" + N + ", ink=" + (100 * ink / (N * N)).toFixed(2) + "%) ===");
for (const [k, v] of Object.entries(res)) console.log(k.padEnd(14), v.toFixed(4));

// Rotational-order test: if it were truly 8-fold rotational (order 8), rot45 would be ~1.
// Test all rotations in 5-degree steps and find the best non-trivial rotation.
let best = { deg: 0, v: 0 };
for (let d = 5; d <= 180; d += 5) { const v = iou(g, rot(d)); if (v > best.v) best = { deg: d, v }; }
console.log(`best non-zero rotation: ${best.deg}deg IoU=${best.v.toFixed(4)}`);
let bestMir = { deg: 0, v: 0 };
for (let d = 0; d <= 179; d += 5) {
  const r = d * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  // reflect across the line at angle d through center, then compare
  const t = transform(g, (x, y) => {
    const dx = x - C, dy = y - C;
    const rx = c * dx + s * dy, ry = s * dx - c * dy; // reflect across line at angle d
    return [Math.round(rx + C), Math.round(ry + C)];
  });
  const v = iou(g, t);
  if (v > bestMir.v) bestMir = { deg: d, v };
}
console.log(`best mirror-axis angle: ${bestMir.deg}deg IoU=${bestMir.v.toFixed(4)}`);

// Angular signature: radial outer extent + ink-per-angular-bin, to count real lobes.
const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
const NB = 360;
const outer = new Float64Array(NB), inner = new Float64Array(NB).fill(1e9), cnt = new Float64Array(NB);
for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
  if (out[y * stride + x * bpp + 3] < THR) continue;
  const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
  let th = Math.atan2(dy, dx); if (th < 0) th += 2 * Math.PI;
  const bi = Math.min(NB - 1, Math.floor(th / (2 * Math.PI) * NB));
  if (r > outer[bi]) outer[bi] = r;
  if (r < inner[bi]) inner[bi] = r;
  cnt[bi]++;
}
console.log("\n=== ANGULAR SIGNATURE (1-deg bins) ===");
console.log("outer radius: min=" + Math.min(...outer).toFixed(1) + " max=" + Math.max(...outer).toFixed(1));
console.log("inner radius: min=" + Math.min(...inner).toFixed(1) + " max=" + Math.max(...inner).toFixed(1));
// Autocorrelation of the angular ink profile -> period reveals the true rotational order
const mean = cnt.reduce((a, b) => a + b, 0) / NB;
const ac = [];
for (let lag = 1; lag <= 120; lag++) {
  let s = 0;
  for (let i = 0; i < NB; i++) s += (cnt[i] - mean) * (cnt[(i + lag) % NB] - mean);
  ac.push({ lag, v: s / NB });
}
const norm0 = cnt.reduce((a, b) => a + (b - mean) ** 2, 0) / NB;
const peaks = ac.map(a => ({ ...a, n: a.v / norm0 })).sort((a, b) => b.n - a.n).slice(0, 8);
console.log("top angular-autocorrelation lags (deg):", peaks.map(p => `${p.lag}(${p.n.toFixed(3)})`).join(" "));
const localMax = ac.map(a => ({ ...a, n: a.v / norm0 })).filter((a, i, arr) => a.v > (arr[i - 1]?.v ?? -1e9) && a.v >= (arr[i + 1]?.v ?? -1e9) && a.n > 0.1);
console.log("local maxima lags(deg):", localMax.map(p => `${p.lag}(${p.n.toFixed(2)})`).join(" "));

// Inner-structure probe: count ink/background transitions along concentric rings.
console.log("\n=== RING TRANSITIONS (ink runs per ring) ===");
for (const rf of [0.10, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.90, 0.97]) {
  const R = rf * (bw / 2);
  const S = 3600; let prev = -1, runs = 0;
  for (let i = 0; i < S; i++) {
    const a = (i / S) * 2 * Math.PI;
    const x = Math.round(cx + R * Math.cos(a)), y = Math.round(cy + R * Math.sin(a));
    const v = (x >= 0 && x < W && y >= 0 && y < H && out[y * stride + x * bpp + 3] >= THR) ? 1 : 0;
    if (prev === 0 && v === 1) runs++;
    prev = v;
  }
  console.log(`r=${(rf * 100).toFixed(0).padStart(3)}% (${R.toFixed(0)}px): ink runs=${runs}`);
}

fs.writeFileSync("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify/gt-symmetry.json", JSON.stringify({ res, best, bestMir, outer: [...outer], inner: [...inner], cnt: [...cnt] }, null, 2));
console.log("\nWROTE gt-symmetry.json");
