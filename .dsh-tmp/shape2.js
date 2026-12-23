// Higher-fidelity view: 160x80 alpha + a binarized "true shape" outline,
// plus precise color of the fully-opaque interior.
const fs = require("fs"), zlib = require("zlib");
const { loadPNG } = require("./pngload.js");
const { W, H, ch, bpp, stride, out } = loadPNG(process.argv[2]);
const alpha = (x, y) => out[y * stride + x * bpp + 3];
const rgb = (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]];

let xmin = W, xmax = -1, ymin = H, ymax = -1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha(x, y) > 40) {
  if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y;
}

// precise color inside the thick stroke: sample pixels that are opaque with opaque neighbours
let rs = 0, gs = 0, bs = 0, n = 0;
const cx = Math.round((xmin + xmax) / 2);
for (let y = ymin; y <= ymax; y++) {
  for (let x = xmin; x <= xmax; x++) {
    if (alpha(x, y) === 255 && alpha(x - 3, y) === 255 && alpha(x + 3, y) === 255 &&
        alpha(x, y - 3) === 255 && alpha(x, y + 3) === 255) {
      const [r, g, b] = rgb(x, y); rs += r; gs += g; bs += b; n++;
    }
  }
}
const R = Math.round(rs / n), G = Math.round(gs / n), B = Math.round(bs / n);
console.log(`solid interior pixels sampled: ${n}`);
console.log(`logo color = rgb(${R},${G},${B})  #${((R << 16) | (G << 8) | B).toString(16).padStart(6, "0")}`);

// stroke width estimate: scan the middle row of the left arc
const my = Math.round((ymin + ymax) / 2);
let runs = [], inRun = false, start = 0;
for (let x = xmin; x <= xmax; x++) {
  const on = alpha(x, my) > 128;
  if (on && !inRun) { inRun = true; start = x; }
  if (!on && inRun) { inRun = false; runs.push([start, x - 1, x - start]); }
}
console.log(`\nhorizontal runs on middle row y=${my}:`, runs.map((r) => `${r[0]}-${r[1]}(w${r[2]})`).join("  "));

// binarized shape, 152 x 76
const W2 = 152, H2 = 76;
console.log(`\nBinarized silhouette (alpha>128), ${W2}x${H2}:`);
for (let ry = 0; ry < H2; ry++) {
  let line = "";
  for (let rx = 0; rx < W2; rx++) {
    let s = 0, n = 0;
    const x0 = xmin + Math.floor(rx * (xmax - xmin + 1) / W2), x1 = xmin + Math.floor((rx + 1) * (xmax - xmin + 1) / W2);
    const y0 = ymin + Math.floor(ry * (ymax - ymin + 1) / H2), y1 = ymin + Math.floor((ry + 1) * (ymax - ymin + 1) / H2);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += alpha(x, y) / 255; n++; }
    line += (n ? s / n : 0) > 0.45 ? "#" : ".";
  }
  console.log("|" + line + "|");
}
