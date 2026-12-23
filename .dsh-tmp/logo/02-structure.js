// Precise structure analysis of the alpha mask.
const fs = require("fs");
const path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/logo";
const img = loadPNG(SRC);
const { W, H, ch, stride, out } = img;
const TH = 128;

const X0 = 149, Y0 = 149, X1 = 1898, Y1 = 1898; // inclusive bbox
const CW = X1 - X0 + 1, CH2 = Y1 - Y0 + 1;       // 1750

// Build binary mask cropped
const mask = new Uint8Array(CW * CH2);
for (let y = 0; y < CH2; y++) {
  for (let x = 0; x < CW; x++) {
    mask[y * CW + x] = out[(y + Y0) * stride + (x + X0) * ch + 3] >= TH ? 1 : 0;
  }
}
const area = mask.reduce((a, b) => a + b, 0);
console.log("cropped", CW, "x", CH2, "ink area", area, "fill%", (100 * area / (CW * CH2)).toFixed(2));

// Row/column profiles at the extremes to find the ring band
function colProfile() {
  const arr = [];
  for (let x = 0; x < CW; x++) {
    let c = 0;
    for (let y = 0; y < CH2; y++) c += mask[y * CW + x];
    arr.push(c);
  }
  return arr;
}
function rowProfile() {
  const arr = [];
  for (let y = 0; y < CH2; y++) {
    let c = 0;
    for (let x = 0; x < CW; x++) c += mask[y * CW + x];
    arr.push(c);
  }
  return arr;
}
const cp = colProfile(), rp = rowProfile();
console.log("colprofile first 40:", cp.slice(0, 40).join(","));
console.log("colprofile last 40:", cp.slice(-40).join(","));
console.log("colprofile mid (860..900):", cp.slice(860, 900).join(","));
console.log("rowprofile first 40:", rp.slice(0, 40).join(","));
console.log("rowprofile mid (860..900):", rp.slice(860, 900).join(","));

// interior bbox per row (to find spindle)
console.log("\n-- per-row interior (y: leftmost ink, rightmost ink, and runs) sampled every 25");
for (let y = 0; y < CH2; y += 25) {
  let l = -1, r = -1;
  const runs = [];
  let inRun = false, s = 0;
  for (let x = 0; x < CW; x++) {
    const v = mask[y * CW + x];
    if (v && !inRun) { inRun = true; s = x; }
    if (!v && inRun) { inRun = false; runs.push([s, x - 1]); }
  }
  if (inRun) runs.push([s, CW - 1]);
  if (runs.length) { l = runs[0][0]; r = runs[runs.length - 1][1]; }
  console.log(String(y).padStart(4), "L", String(l).padStart(4), "R", String(r).padStart(4), "runs", runs.length, JSON.stringify(runs.filter(q => q[1] - q[0] > 2).slice(0, 14)));
}

// Extent of the spindle: columns where ink exists near vertical center but small radius
console.log("\n-- horizontal runs every 20 rows in the central band, wide runs only");
