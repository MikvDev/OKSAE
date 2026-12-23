// Find exact center + ring radii, and check 45-deg rotational symmetry.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/logo";
const img = loadPNG(SRC);
const { W, H, ch, stride, out } = img;
const TH = 128;
function A(x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 0 : out[y * stride + x * ch + 3]; }
function B(x, y) { return A(x, y) >= TH ? 1 : 0; }

// 1) Exhaustive-ish center search: for candidate centers, measure how well
//    the outer boundary is a circle. Use coarse+fine grid.
function scoreRing(cx, cy) {
  // sample outer radius at many angles; want low variance of maxR
  let sum = 0, sum2 = 0, n = 0;
  const rs = [];
  for (let i = 0; i < 720; i++) {
    const th = i * Math.PI / 360;
    const dx = Math.cos(th), dy = Math.sin(th);
    let maxR = 0;
    for (let r = 950; r > 100; r -= 1) {
      const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r);
      if (B(x, y)) { maxR = r; break; }
    }
    rs.push(maxR); sum += maxR; sum2 += maxR * maxR; n++;
  }
  const mean = sum / n;
  const sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  return { mean, sd, rs };
}
let best = null;
for (let cx = 985; cx <= 1065; cx += 2) {
  for (let cy = 985; cy <= 1065; cy += 2) {
    const s = scoreRing(cx, cy);
    const cost = s.sd + Math.abs(s.mean - 875) * 0.5;
    if (!best || cost < best.cost) best = { cx, cy, cost, ...s };
  }
}
console.log("coarse best center", best.cx, best.cy, "meanR", best.mean.toFixed(2), "sd", best.sd.toFixed(2));
let best2 = best;
for (let cx = best.cx - 3; cx <= best.cx + 3; cx += 0.5) {
  for (let cy = best.cy - 3; cy <= best.cy + 3; cy += 0.5) {
    const s = scoreRing(cx, cy);
    const cost = s.sd + Math.abs(s.mean - 875) * 0.5;
    if (cost < best2.cost) best2 = { cx, cy, cost, ...s };
  }
}
console.log("fine best center", best2.cx, best2.cy, "meanR", best2.mean.toFixed(2), "sd", best2.sd.toFixed(2));
const CCX = best2.cx, CCY = best2.cy;

// 2) radial profile averaged and per-angle (sorted) -> find band
const prof = [];
for (let i = 0; i < 1440; i++) {
  const th = i * Math.PI / 720;
  const dx = Math.cos(th), dy = Math.sin(th);
  const row = [];
  for (let r = 0; r <= 950; r += 0.5) {
    const x = Math.round(CCX + dx * r), y = Math.round(CCY + dy * r);
    row.push(B(x, y));
  }
  prof.push(row);
}
const NR = prof[0].length;
const avg = new Array(NR).fill(0);
for (const row of prof) for (let i = 0; i < NR; i++) avg[i] += row[i];
for (let i = 0; i < NR; i++) avg[i] /= prof.length;
let s = "";
for (let i = 0; i < NR; i += 4) s += `${(i * 0.5).toFixed(0)}:${avg[i].toFixed(2)} `;
console.log("\navg occupancy vs radius (0..950):\n" + s);

// 3) first ink radius and last ink radius per angle (10 deg grid)
console.log("\nangle: firstR lastR  (per 5 deg)");
let out2 = "";
for (let d = 0; d < 360; d += 5) {
  const i = d * 4;
  const row = prof[i];
  let f = -1, l = -1, cnt = 0;
  for (let k = 0; k < NR; k++) if (row[k]) { if (f < 0) f = k * 0.5; l = k * 0.5; cnt++; }
  out2 += `${d}:${f.toFixed(0)}/${l.toFixed(0)}(${(cnt * 0.5 / 870 * 100).toFixed(0)}%) `;
}
console.log(out2);

// 4) 45-degree rotational symmetry test
function maskAt(x, y) { return B(Math.round(x), Math.round(y)); }
function symScore(deg) {
  const th = deg * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
  let inter = 0, uni = 0;
  for (let y = 149; y <= 1898; y += 3) {
    for (let x = 149; x <= 1898; x += 3) {
      const a = maskAt(x, y);
      if (!a && !mx(x, y)) continue;
      const rx = CCX + (x - CCX) * c - (y - CCY) * sn;
      const ry = CCY + (x - CCX) * sn + (y - CCY) * c;
      const b = maskAt(rx, ry);
      if (a && b) inter++;
      if (a || b) uni++;
    }
  }
  function mx() { return 1; }
  return inter / uni;
}
function symScore2(deg) {
  const th = deg * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
  let inter = 0, uni = 0;
  for (let y = 149; y <= 1898; y += 3) {
    for (let x = 149; x <= 1898; x += 3) {
      const a = B(x, y);
      const rx = CCX + (x - CCX) * c - (y - CCY) * sn;
      const ry = CCY + (x - CCX) * sn + (y - CCY) * c;
      const b = B(Math.round(rx), Math.round(ry));
      if (a && b) inter++; else if (a || b) uni++;
    }
  }
  return inter / (inter + uni);
}
console.log("\nrotational symmetry IoU (about fine center):");
for (const d of [0, 15, 22.5, 30, 45, 60, 90, 120, 180]) {
  console.log("  " + d + "deg : " + symScore2(d).toFixed(4));
}
// also about bbox center
console.log("\nrotational symmetry IoU about bbox center (1023.5,1023.5):");
{
  const ccx = 1023.5, ccy = 1023.5;
  for (const d of [45, 90, 180]) {
    const th = d * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    let inter = 0, uni = 0;
    for (let y = 149; y <= 1898; y += 3) for (let x = 149; x <= 1898; x += 3) {
      const a = B(x, y);
      const rx = ccx + (x - ccx) * c - (y - ccy) * sn;
      const ry = ccy + (x - ccx) * sn + (y - ccy) * c;
      const b = B(Math.round(rx), Math.round(ry));
      if (a && b) inter++; else if (a || b) uni++;
    }
    console.log("  " + d + "deg : " + (inter / (inter + uni)).toFixed(4));
  }
}
fs.writeFileSync(OUT + "/center.json", JSON.stringify({ CCX, CCY }));
