// Test the mask's true rotational symmetry by rotating the binary mask and measuring IoU.
const { loadPNG } = require("./pngload.js");
const { W, H, bpp, stride, out } = loadPNG(process.argv[2]);
const alpha = (x, y) => (x >= 0 && x < W && y >= 0 && y < H) ? out[y * stride + x * bpp + 3] : 0;

let xmin = W, xmax = -1, ymin = H, ymax = -1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha(x, y) > 40) {
  if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y;
}
const cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2, rad = (xmax - xmin + 1) / 2;
const N = 512; // sample grid over the content box
const M = new Uint8Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = xmin + (i + 0.5) * (xmax - xmin + 1) / N;
  const y = ymin + (j + 0.5) * (ymax - ymin + 1) / N;
  M[j * N + i] = alpha(Math.round(x), Math.round(y)) > 128 ? 1 : 0;
}
let ink = 0; for (const v of M) ink += v;
console.log(`mask ${N}x${N}, ink ${ink} (${(ink / (N * N) * 100).toFixed(2)}% of box)`);

function rotated(deg) {
  const th = deg * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  const R = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    // map destination -> source (inverse rotation about grid center)
    const dx = i - N / 2, dy = j - N / 2;
    const sx = Math.round(N / 2 + dx * c + dy * s);
    const sy = Math.round(N / 2 + -dx * s + dy * c);
    if (sx >= 0 && sx < N && sy >= 0 && sy < N) R[j * N + i] = M[sy * N + sx];
  }
  return R;
}
function iou(A, B) {
  let inter = 0, uni = 0;
  for (let k = 0; k < A.length; k++) { const a = A[k], b = B[k]; if (a & b) inter++; if (a | b) uni++; }
  return inter / uni;
}
console.log("\nrotational self-IoU of the source mask:");
for (const d of [0, 15, 30, 45, 60, 72, 90, 120, 180]) {
  console.log(`  rotate ${String(d).padStart(3)}deg -> IoU ${iou(M, rotated(d)).toFixed(4)}`);
}
// mirror symmetry
function mirrored() {
  const R = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) R[j * N + i] = M[j * N + (N - 1 - i)];
  return R;
}
console.log(`  mirror X        -> IoU ${iou(M, mirrored()).toFixed(4)}`);
