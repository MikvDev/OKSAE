// Find ALL contours (outer + holes) by scanning for unvisited boundary pixels,
// using Moore tracing on the ink and marking the traced loop interior as visited.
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

// ---------------------------------------------------------------
// Label connected components of the BACKGROUND (ink==0) inside the bbox.
// Each background component that does not touch the bbox border is a HOLE.
// ---------------------------------------------------------------
const X0 = 149, Y0 = 149, X1 = 1898, Y1 = 1898;
const lab = new Int32Array(W * H).fill(0);
let nlab = 0;
const comps = [];
const stack = [];
for (let y = Y0; y <= Y1; y++) {
  for (let x = X0; x <= X1; x++) {
    if (M[y * W + x] || lab[y * W + x]) continue;
    nlab++;
    lab[y * W + x] = nlab;
    stack.length = 0; stack.push(y * W + x);
    let n = 0, bx0 = x, bx1 = x, by0 = y, by1 = y, touchesBorder = false;
    const pixels = [];
    while (stack.length) {
      const p = stack.pop(); const py = (p / W) | 0, px = p - py * W;
      n++; pixels.push(p);
      if (px < bx0) bx0 = px; if (px > bx1) bx1 = px;
      if (py < by0) by0 = py; if (py > by1) by1 = py;
      if (px === X0 || px === X1 || py === Y0 || py === Y1) touchesBorder = true;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = px + dx, ny = py + dy;
        if (nx < X0 || ny < Y0 || nx > X1 || ny > Y1) continue;
        const q = ny * W + nx;
        if (M[q] || lab[q]) continue;
        lab[q] = nlab; stack.push(q);
      }
    }
    comps.push({ id: nlab, n, bx0, by0, bx1, by1, touchesBorder, pixels });
  }
}
comps.sort((a, b) => b.n - a.n);
console.log("background components:", comps.length);
console.log("(n, bbox, touchesBorder) top 20:");
for (const c of comps.slice(0, 20)) console.log(`  n=${String(c.n).padStart(7)} bbox=[${c.bx0},${c.by0}..${c.bx1},${c.by1}] border=${c.touchesBorder}`);
const holes = comps.filter(c => !c.touchesBorder);
console.log("\nHOLES (background comps not touching border):", holes.length, "total hole px", holes.reduce((a, c) => a + c.n, 0));

// Classify each hole: is it a big symmetric void or a slot?
// For each hole, compute centroid offset from center
for (const h of holes.slice(0, 30)) {
  let sx = 0, sy = 0;
  for (const p of h.pixels) { const y = (p / W) | 0; sx += p - y * W; sy += y; }
  const cx = sx / h.n, cy = sy / h.n;
  const r = Math.hypot(cx - 1023.5, cy - 1023.5);
  let ang = Math.atan2(cy - 1023.5, cx - 1023.5) * 180 / Math.PI; if (ang < 0) ang += 360;
  console.log(`hole id=${h.id} n=${h.n} area=${(h.n / 1050652 * 100).toFixed(2)}% centroid=(${cx.toFixed(0)},${cy.toFixed(0)}) r=${r.toFixed(0)} ang=${ang.toFixed(1)} bbox=[${h.bx0},${h.by0}..${h.bx1},${h.by1}] size=${h.bx1-h.bx0+1}x${h.by1-h.by0+1}`);
}
fs.writeFileSync(DIR + "/holes.json", JSON.stringify(holes.map(h => ({ id: h.id, n: h.n, bx0: h.bx0, by0: h.by0, bx1: h.bx1, by1: h.by1 }))));
