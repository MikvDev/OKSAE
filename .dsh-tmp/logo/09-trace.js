// Robust Moore-neighbour boundary tracing + Douglas-Peucker.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const DIR = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/logo";
const src = loadPNG(SRC);
const { W, H, ch, stride, out } = src;
const TH = 128;
const M = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) M[y * W + x] = out[y * stride + x * ch + 3] >= TH ? 1 : 0;
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : M[y * W + x];

// Moore-neighbour tracing (clockwise), starting from the topmost-leftmost ink pixel.
let sx = -1, sy = -1;
outer:
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y * W + x]) { sx = x; sy = y; break outer; }
console.log("start pixel:", sx, sy);

const N8 = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]; // clockwise: E,SE,S,SW,W,NW,N,NE
const contour = [];
let cx = sx, cy = sy;
let bdir = 6; // came from N (we entered from above)
let startDir = 6;
let guard = 0;
do {
  contour.push([cx, cy]);
  // search neighbours clockwise starting from (backtrack dir + 1) ... find first ink
  let found = -1;
  for (let k = 1; k <= 8; k++) {
    const d = (bdir + k) % 8;
    const nx = cx + N8[d][0], ny = cy + N8[d][1];
    if (at(nx, ny)) { found = d; break; }
  }
  if (found < 0) break; // isolated pixel
  bdir = (found + 4) % 8; // direction we came from next time
  cx += N8[found][0]; cy += N8[found][1];
  if (++guard > 4e6) { console.log("guard hit"); break; }
} while (!(cx === sx && cy === sy) || guard < 3);
console.log("contour length:", contour.length);

function area(pts) { let A = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; A += x0 * y1 - x1 * y0; } return Math.abs(A / 2); }
console.log("contour area:", area(contour).toFixed(0), " mask area:", M.reduce((a, b) => a + b, 0));

// Douglas-Peucker (closed contour: split at the two farthest points)
function dpOpen(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length); keep[0] = 1; keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b - a < 2) continue;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L;
      if (d > best) { best = d; bi = i; }
    }
    if (best > eps) { keep[bi] = 1; stack.push([a, bi], [bi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function dpClosed(pts, eps) {
  // rotate so we start at the pixel farthest from the first, then split there
  let far = 0, fd = -1;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > fd) { fd = d; far = i; } }
  const a = pts.slice(0, far), b = pts.slice(far);
  const ra = dpOpen(a, eps), rb = dpOpen([...b, pts[0]], eps);
  return ra.concat(rb.slice(0, -1));
}
console.log("\nDP vertex counts (closed):");
const results = {};
for (const eps of [0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 20]) {
  const s = dpClosed(contour, eps);
  results[eps] = s;
  console.log("  eps=" + eps + " -> " + s.length + " vertices");
}
// Report the area error for each simplification
console.log("\narea error vs eps:");
for (const eps of Object.keys(results)) {
  const a = area(results[eps]);
  console.log("  eps=" + eps + " area=" + a.toFixed(0) + " err=" + ((a - 1050652) / 1050652 * 100).toFixed(2) + "%");
}
fs.writeFileSync(DIR + "/outline-eps2.json", JSON.stringify(results[2]));
fs.writeFileSync(DIR + "/outline-eps1.json", JSON.stringify(results[1]));
fs.writeFileSync(DIR + "/outline-eps4.json", JSON.stringify(results[4]));

// Print the eps=3 outline as a compact coord list to eyeball structure
console.log("\neps=3 outline (" + results[3].length + " pts):");
console.log(results[3].map(([x, y]) => `${x},${y}`).join(" "));
