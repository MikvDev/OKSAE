// Full detail: axis-aligned analysis, mirror axis test, connected components,
// and a fine ASCII at high res to identify primitives.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const img = loadPNG(SRC);
const { W, H, ch, stride, out } = img;
const TH = 128;
function B(x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 0 : (out[y * stride + x * ch + 3] >= TH ? 1 : 0); }
const CCX = 1023.5, CCY = 1023.5;

// mirror tests about axis angle 0 (vertical axis = mirror in x) etc.
function mirrorIoU(axisDeg) {
  // axis through center at angle axisDeg; reflect point across the line
  const t = axisDeg * Math.PI / 180, c = Math.cos(2 * t), s = Math.sin(2 * t);
  let inter = 0, uni = 0;
  for (let y = 100; y <= 1950; y += 2) {
    for (let x = 100; x <= 1950; x += 2) {
      const px = x - CCX, py = y - CCY;
      const rx = CCX + px * c + py * s;
      const ry = CCY + px * s - py * c;
      const a = B(x, y), b = B(Math.round(rx), Math.round(ry));
      if (a && b) inter++; else if (a || b) uni++;
    }
  }
  return inter / (inter + uni);
}
console.log("mirror IoU by axis angle (0 = vertical axis, 90 = horizontal axis):");
for (const d of [0, 22.5, 45, 67.5, 90, 135]) console.log("  axis " + d + "deg -> " + mirrorIoU(d).toFixed(4));

// connected components of the OUTER RING region (r>800) and of interior
function cc(pred) {
  const seen = new Uint8Array(W * H);
  const comps = [];
  for (let y = 149; y <= 1898; y++) for (let x = 149; x <= 1898; x++) {
    if (seen[y * W + x] || !B(x, y) || !pred(x, y)) continue;
    const st = [[x, y]]; seen[y * W + x] = 1;
    let n = 0, x0 = x, x1 = x, y0 = y, y1 = y;
    while (st.length) {
      const [cx, cy] = st.pop(); n++;
      if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 149 || ny < 149 || nx > 1898 || ny > 1898) continue;
        if (seen[ny * W + nx] || !B(nx, ny) || !pred(nx, ny)) continue;
        seen[ny * W + nx] = 1; st.push([nx, ny]);
      }
    }
    comps.push({ n, x0, x1, y0, y1 });
  }
  return comps.sort((a, b) => b.n - a.n);
}
const R = (x, y) => Math.hypot(x - CCX, y - CCY);
console.log("\ncomponents with r>800 (outer ring):");
console.log(cc((x, y) => R(x, y) > 800).slice(0, 12));
console.log("\nALL components:");
const all = cc(() => true);
console.log("count:", all.length);
console.log(all.slice(0, 15));

// Fine ASCII of a QUADRANT to see primitives, using the whole image at 160 wide
const N = 160;
for (let gy = 0; gy < N; gy++) { /* placeholder */ }
const lines = [];
for (let gy = 0; gy < N; gy++) {
  let s = "";
  for (let gx = 0; gx < N; gx++) {
    const x0 = Math.round(149 + gx * 1750 / N), x1 = Math.round(149 + (gx + 1) * 1750 / N);
    const y0 = Math.round(149 + gy * 1750 / N), y1 = Math.round(149 + (gy + 1) * 1750 / N);
    let sum = 0, cnt = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { sum += B(x, y); cnt++; }
    const v = cnt ? sum / cnt : 0;
    s += v < 0.15 ? "." : v < 0.5 ? ":" : v < 0.85 ? "+" : "#";
  }
  lines.push(s);
}
fs.writeFileSync("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/logo/ascii-160.txt", lines.join("\n"));
console.log("\n" + lines.join("\n"));
