// Locate the logo marks in a full-page screenshot precisely:
// 1) find connected components of "brand-green-ish" pixels 2) filter to roughly circular/square islands
// 3) report each component's bbox, ink, coverage -> identifies navbar and footer marks independently of layout guesses.
const fs = require("fs"), path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

function hex2rgb(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }

// Is a pixel "logo ink"? The logo is a saturated olive-green. Distinguish it from
// neutral backgrounds (r~g) and from the ivory (near-white, low saturation) and graphite (dark, r~g~b).
function isLogoInk(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  // olive green: green >= red > blue, meaningful saturation, not near-black, not near-white
  const greenish = g >= r && r > b;
  return greenish && sat > 0.12 && max > 60 && !(min > 200) && (g - b) > 18;
}

function components(pngPath, { minPix = 40, maxGap = 2 } = {}) {
  const img = loadPNG(pngPath); const { W, H, bpp, stride, out } = img;
  const mask = new Uint8Array(W * H);
  let total = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * stride + x * bpp;
    if (isLogoInk(out[o], out[o + 1], out[o + 2])) { mask[y * W + x] = 1; total++; }
  }
  // dilate a little so antialiased gaps don't split one mark into many components
  const dil = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!mask[y * W + x]) continue;
    for (let dy = -maxGap; dy <= maxGap; dy++) for (let dx = -maxGap; dx <= maxGap; dx++) {
      const yy = y + dy, xx = x + dx;
      if (yy >= 0 && yy < H && xx >= 0 && xx < W) dil[yy * W + xx] = 1;
    }
  }
  // flood fill components on the dilated mask, but measure stats from the ORIGINAL mask
  const label = new Int32Array(W * H).fill(-1);
  const comps = [];
  const stack = [];
  for (let sy = 0; sy < H; sy++) for (let sx = 0; sx < W; sx++) {
    const si = sy * W + sx;
    if (!dil[si] || label[si] !== -1) continue;
    const id = comps.length;
    const c = { id, minX: 1e9, minY: 1e9, maxX: -1, maxY: -1, px: 0, inkPx: 0, sumR: 0, sumG: 0, sumB: 0 };
    stack.length = 0; stack.push(si); label[si] = id;
    while (stack.length) {
      const i = stack.pop();
      const x = i % W, y = (i - x) / W;
      if (mask[i]) {
        c.inkPx++; const o = y * stride + x * bpp;
        c.sumR += out[o]; c.sumG += out[o + 1]; c.sumB += out[o + 2];
        if (x < c.minX) c.minX = x; if (x > c.maxX) c.maxX = x;
        if (y < c.minY) c.minY = y; if (y > c.maxY) c.maxY = y;
      }
      if (x > 0 && dil[i - 1] && label[i - 1] === -1) { label[i - 1] = id; stack.push(i - 1); }
      if (x < W - 1 && dil[i + 1] && label[i + 1] === -1) { label[i + 1] = id; stack.push(i + 1); }
      if (y > 0 && dil[i - W] && label[i - W] === -1) { label[i - W] = id; stack.push(i - W); }
      if (y < H - 1 && dil[i + W] && label[i + W] === -1) { label[i + W] = id; stack.push(i + W); }
    }
    if (c.inkPx >= minPix) comps.push(c);
  }
  for (const c of comps) {
    c.w = c.maxX - c.minX + 1; c.h = c.maxY - c.minY + 1;
    c.aspect = c.w / c.h;
    c.covOfBbox = (100 * c.inkPx) / (c.w * c.h);
    c.pctOfImage = (100 * c.inkPx) / (W * H);
    c.avgColor = c.inkPx ? [Math.round(c.sumR / c.inkPx), Math.round(c.sumG / c.inkPx), Math.round(c.sumB / c.inkPx)] : null;
    c.avgHex = c.avgColor ? "#" + c.avgColor.map(v => v.toString(16).padStart(2, "0")).join("") : null;
    c.squareness = Math.min(c.w, c.h) / Math.max(c.w, c.h);
  }
  comps.sort((a, b) => b.inkPx - a.inkPx);
  return { W, H, totalInk: total, comps };
}

module.exports = { components, isLogoInk, hex2rgb };

if (require.main === module) {
  const p = process.argv[2];
  const r = components(p);
  console.log(`image ${r.W}x${r.H}; brand-greenish ink px = ${r.totalInk} (${(100 * r.totalInk / (r.W * r.H)).toFixed(2)}% of image)`);
  console.log(`components >= 40 px: ${r.comps.length}`);
  console.log("\ntop components (candidate logo marks):");
  for (const c of r.comps.slice(0, 12)) {
    console.log(`  #${c.id} ${c.w}x${c.h} at (${c.minX},${c.minY}) ink=${c.inkPx} covOfBbox=${c.covOfBbox.toFixed(1)}% aspect=${c.aspect.toFixed(3)} squareness=${c.squareness.toFixed(3)} avg=${c.avgHex}`);
  }
  // Heuristic: the logo mark is a ring/tree, so a compact, square, ring-like component ~40-95% covOfBbox
  const cands = r.comps.filter(c => c.squareness > 0.85 && c.covOfBbox > 5 && c.covOfBbox < 98 && c.inkPx >= 100);
  console.log(`\nring-like square candidates: ${cands.length}`);
  for (const c of cands) console.log(`  #${c.id} ${c.w}x${c.h} at (${c.minX},${c.minY}) ink=${c.inkPx} cov=${c.covOfBbox.toFixed(1)}% avg=${c.avgHex}`);
}
