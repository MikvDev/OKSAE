// Load source PNG, verify basic facts, dump alpha silhouette downsample.
const fs = require("fs");
const path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/logo";

const img = loadPNG(SRC);
const { W, H, ch, stride, out } = img;
console.log("W,H,ch,stride:", W, H, ch, stride);

function alphaAt(x, y) {
  const o = y * stride + x * ch;
  return out[o + 3];
}
function rgbAt(x, y) {
  const o = y * stride + x * ch;
  return [out[o], out[o + 1], out[o + 2]];
}

// bbox of alpha>0 and alpha>=128
let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
let cx0 = 1e9, cy0 = 1e9, cx1 = -1, cy1 = -1;
const hist = new Array(256).fill(0);
const colorCount = new Map();
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const a = alphaAt(x, y);
    hist[a]++;
    if (a > 0) {
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
      if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
    if (a >= 128) {
      if (x < cx0) cx0 = x; if (x > cx1) cx1 = x;
      if (y < cy0) cy0 = y; if (y > cy1) cy1 = y;
      if (a > 200) {
        const k = rgbAt(x, y).join(",");
        colorCount.set(k, (colorCount.get(k) || 0) + 1);
      }
    }
  }
}
console.log("bbox alpha>0  :", bx0, by0, bx1, by1, "size", bx1 - bx0 + 1, by1 - by0 + 1);
console.log("bbox alpha>=128:", cx0, cy0, cx1, cy1, "size", cx1 - cx0 + 1, cy1 - cy0 + 1);

// top colors
const top = [...colorCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
console.log("top colors:", top);

// alpha histogram summary
let nz = 0, soft = 0, hard = 0;
for (let a = 0; a < 256; a++) { if (hist[a]) nz += hist[a]; if (a > 0 && a < 255) soft += hist[a]; if (a >= 128) hard += hist[a]; }
console.log("pixels alpha>=128:", hard, " 0<a<255:", soft);

// ASCII dump at 128x128
const N = 128;
const lines = [];
for (let gy = 0; gy < N; gy++) {
  let s = "";
  for (let gx = 0; gx < N; gx++) {
    // supersample alpha coverage in block
    const x0 = Math.floor(gx * W / N), x1 = Math.floor((gx + 1) * W / N);
    const y0 = Math.floor(gy * H / N), y1 = Math.floor((gy + 1) * H / N);
    let sum = 0, cnt = 0;
    for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) { sum += alphaAt(x, y) / 255; cnt++; }
    const v = cnt ? sum / cnt : 0;
    s += v < 0.08 ? "." : v < 0.3 ? ":" : v < 0.6 ? "+" : v < 0.85 ? "#" : "@";
  }
  lines.push(s);
}
fs.writeFileSync(path.join(OUT, "ascii-128.txt"), lines.join("\n"));
console.log("\n" + lines.join("\n"));

// radial extent per angle at 0.5 deg steps, from center of content bbox
const ccx = (bx0 + bx1) / 2, ccy = (by0 + by1) / 2;
console.log("\ncenter:", ccx, ccy);
const rows = [];
for (let deg = 0; deg < 360; deg += 1) {
  const th = deg * Math.PI / 180;
  const dx = Math.cos(th), dy = Math.sin(th);
  let maxR = 0, minR = 1e9, filled = 0, total = 0;
  for (let r = 0; r < 1100; r += 0.5) {
    const x = Math.round(ccx + dx * r), y = Math.round(ccy + dy * r);
    if (x < 0 || y < 0 || x >= W || y >= H) break;
    const a = alphaAt(x, y);
    total++;
    if (a >= 128) { if (r > maxR) maxR = r; if (r < minR) minR = r; filled++; }
  }
  rows.push({ deg, maxR, minR: filled ? minR : 0, fill: total ? filled / total : 0 });
}
// print compact: outer radius per 3 deg
let s2 = "";
for (let i = 0; i < 360; i += 3) s2 += `${i}:${rows[i].maxR.toFixed(0)} `;
console.log("maxR per 3deg:\n" + s2);
let s3 = "";
for (let i = 0; i < 360; i += 3) s3 += `${i}:${rows[i].minR.toFixed(0)} `;
console.log("minR(filled) per 3deg:\n" + s3);
let s4 = "";
for (let i = 0; i < 360; i += 3) s4 += `${i}:${(rows[i].fill * 100).toFixed(0)} `;
console.log("fill% per 3deg:\n" + s4);
fs.writeFileSync(path.join(OUT, "radial.json"), JSON.stringify({ ccx, ccy, rows }));
