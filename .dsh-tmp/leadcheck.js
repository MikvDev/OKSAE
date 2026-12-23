// Lead's independent tool: binarize an image's ink and emit a normalized mask,
// plus an IoU comparator between two images. Used to judge the final logo myself.
const { loadPNG } = require("./pngload.js");
const fs = require("fs");

// mode "alpha"  -> ink = alpha channel (for source PNG / renders with transparency)
// mode "dark"   -> ink = darkness on white bg (for opaque renders)
function maskFrom(file, mode, N) {
  const { W, H, bpp, stride, out } = loadPNG(file);
  const isInk = (x, y) => {
    const o = y * stride + x * bpp;
    if (mode === "alpha") return out[o + 3] > 128;
    const r = out[o], g = out[o + 1], b = out[o + 2];
    // treat saturated sage/green or dark pixels as ink; white/near-white as bg
    const dark = Math.min(r, g, b) < 200;
    const sat = Math.max(r, g, b) - Math.min(r, g, b) > 24;
    return dark || sat;
  };
  let xmin = W, xmax = -1, ymin = H, ymax = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isInk(x, y)) {
    if (x < xmin) xmin = x; if (x > xmax) xmax = x;
    if (y < ymin) ymin = y; if (y > ymax) ymax = y;
  }
  if (xmax < 0) return { mask: new Uint8Array(N * N), xmin, xmax, ymin, ymax, W, H, cover: 0 };
  const M = new Uint8Array(N * N);
  let ink = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = xmin + (i + 0.5) * (xmax - xmin + 1) / N;
    const y = ymin + (j + 0.5) * (ymax - ymin + 1) / N;
    if (isInk(Math.min(W - 1, Math.round(x)), Math.min(H - 1, Math.round(y)))) { M[j * N + i] = 1; ink++; }
  }
  return { mask: M, xmin, xmax, ymin, ymax, W, H, cover: ink / (N * N), box: [xmax - xmin + 1, ymax - ymin + 1] };
}

function iou(A, B) {
  let inter = 0, uni = 0;
  for (let k = 0; k < A.length; k++) { const a = A[k], b = B[k]; if (a & b) inter++; if (a | b) uni++; }
  return uni ? inter / uni : 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const N = parseInt(args.pop(), 10) || 400;
  const [fa, ma, fb, mb] = args;
  const A = maskFrom(fa, ma, N);
  console.log(`A ${fa} [${ma}] bbox ${A.box ? A.box.join("x") : "?"} cover ${(A.cover * 100).toFixed(2)}%`);
  if (!fb) process.exit(0);
  const B = maskFrom(fb, mb, N);
  console.log(`B ${fb} [${mb}] bbox ${B.box ? B.box.join("x") : "?"} cover ${(B.cover * 100).toFixed(2)}%`);
  console.log(`IoU A vs B = ${iou(A.mask, B.mask).toFixed(4)}`);
}
module.exports = { maskFrom, iou };
