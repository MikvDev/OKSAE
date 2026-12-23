// Extract the true outline(s) of the mask: marching-squares contours,
// then simplify (Douglas-Peucker) at several tolerances to learn how many
// vertices a faithful vector reproduction needs.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const DIR = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/logo";
const src = loadPNG(SRC);
const { W, H, ch, stride, out } = src;
const TH = 128;
// work on the upsampled (2x) grid for sub-pixel via 2x2 supersample of alpha coverage
// Instead: build a coverage field at 2x resolution: cov[y][x] = avg alpha of 2x2 block
const S = 2;
const CW = W * S, CHH = H * S;
const cov = new Float32Array(CW * CHH);
for (let y = 0; y < CHH; y += 2) {
  for (let x = 0; x < CW; x += 2) {
    const o = ((y >> 1) * stride) + ((x >> 1) * ch) + 3;
    const a = out[o] / 255;
    cov[y * CW + x] = a; cov[y * CW + x + 1] = a;
    cov[(y + 1) * CW + x] = a; cov[(y + 1) * CW + x + 1] = a;
  }
}
function C(x, y) { return (x < 0 || y < 0 || x >= CW || y >= CHH) ? 0 : cov[y * CW + x]; }

// marching squares on threshold 0.5, tracing with linear interpolation
function contour(startX, startY) {
  // find a boundary crossing along a horizontal scan from a known-inside point
  const DIRS = [[1,0],[0,1],[-1,0],[0,-1]];
  // Use simple boundary following on the binary grid (crack following)
  const pts = [];
  // crack-following: walk pixel edges
  let x = startX, y = startY;
  // move left until outside
  while (C(x - 1, y) >= 0.5) x--;
  const sx = x, sy = y;
  let dir = 3; // up
  let guard = 0;
  do {
    pts.push([x, y]);
    // determine next direction (clockwise crack following)
    const up = C(x, y - 1) >= 0.5, right = C(x + 1, y) >= 0.5, down = C(x, y + 1) >= 0.5, left = C(x - 1, y) >= 0.5;
    if (dir === 3) { if (left) dir = 0; else if (up) dir = 3; else dir = 1; }
    else if (dir === 1) { if (up) dir = 3; else if (right) dir = 1; else dir = 2; }
    else if (dir === 2) { if (right) dir = 1; else if (down) dir = 2; else dir = 0; }
    else { if (down) dir = 2; else if (left) dir = 0; else dir = 3; }
    if (dir === 0) x--; else if (dir === 1) x++; else if (dir === 2) y++; else y--;
    if (++guard > 50e6) throw new Error("guard");
  } while (!(x === sx && y === sy) && guard < 5e6);
  return pts;
}

function perimeterArea(pts) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; A += x0 * y1 - x1 * y0; }
  return A / 2;
}
// find the outermost contour: start from leftmost ink on the center row
let sY = -1;
for (let y = 0; y < H; y++) if (out[y * stride + (1024 * ch) + 3] >= TH) { sY = y; break; }
const p0 = contour(1024, sY);
console.log("outer contour points:", p0.length, "area(px at 2x):", Math.abs(perimeterArea(p0)).toFixed(0), "=> at 1x:", (Math.abs(perimeterArea(p0)) / (S * S)).toFixed(0));

// Douglas-Peucker
function dp(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = 1; keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b - a < 2) continue;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      const d = Math.abs((px - ax) * dy - (py - ay) * dx) / L;
      if (d > best) { best = d; bi = i; }
    }
    if (best > eps) { keep[bi] = 1; stack.push([a, bi], [bi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
for (const eps of [0.5, 1, 2, 3, 5, 8, 12]) {
  const s = dp(p0, eps * S);
  console.log("eps(1x)=" + eps + " -> vertices " + s.length);
}
const simp = dp(p0, 2 * S);
fs.writeFileSync(DIR + "/outline-2px.json", JSON.stringify(simp.map(([x, y]) => [x / S, y / S])));
console.log("\nfirst 40 simplified pts (1x coords, eps=2):");
console.log(simp.slice(0, 40).map(([x, y]) => `(${(x / S).toFixed(0)},${(y / S).toFixed(0)})`).join(" "));
