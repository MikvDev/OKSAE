// Analyze the traced SVG: signed area per path, ink mass per y/x band.
const fs = require("fs");
const src = process.argv[2];
const raw = fs.readFileSync(src, "utf8");

const pathRe = /<path d="([^"]+)"\s*\/>/gs;
const paths = [...raw.matchAll(pathRe)].map((m) => m[1]);

// Minimal relative/absolute path parser (M, m, c, C, l, L, z).
function parseSubpaths(d) {
  const tokens = d.match(/[MmLlCcZzHhVv]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
  const subpaths = [];
  let cur = null;
  let cx = 0, cy = 0, startX = 0, startY = 0;
  let i = 0;
  const num = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    const t = tokens[i++];
    if (t === "M" || t === "m") {
      if (cur) subpaths.push(cur);
      cur = [];
      let x = num(), y = num();
      if (t === "m") { x += cx; y += cy; }
      cx = x; cy = y; startX = x; startY = y;
      cur.push([cx, cy]);
      while (i < tokens.length && /^-?[\d.]/.test(tokens[i])) {
        let nx = num(), ny = num();
        if (t === "m") { nx += cx; ny += cy; }
        cx = nx; cy = ny; cur.push([cx, cy]);
      }
    } else if (t === "c" || t === "C") {
      while (i < tokens.length && /^-?[\d.]/.test(tokens[i])) {
        let x1 = num(), y1 = num(), x2 = num(), y2 = num(), x = num(), y = num();
        if (t === "c") { x1 += cx; y1 += cy; x2 += cx; y2 += cy; x += cx; y += cy; }
        // sample cubic
        const p0 = [cx, cy];
        for (let s = 1; s <= 8; s++) {
          const u = s / 8, v = 1 - u;
          const bx = v*v*v*p0[0] + 3*v*v*u*x1 + 3*v*u*u*x2 + u*u*u*x;
          const by = v*v*v*p0[1] + 3*v*v*u*y1 + 3*v*u*u*y2 + u*u*u*y;
          cur.push([bx, by]);
        }
        cx = x; cy = y;
      }
    } else if (t === "l" || t === "L") {
      while (i < tokens.length && /^-?[\d.]/.test(tokens[i])) {
        let x = num(), y = num();
        if (t === "l") { x += cx; y += cy; }
        cx = x; cy = y; cur.push([cx, cy]);
      }
    } else if (t === "z" || t === "Z") {
      if (cur && cur.length) cur.push([startX, startY]);
    }
  }
  if (cur) subpaths.push(cur);
  return subpaths;
}

function area(pts) {
  let a = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    a += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
  }
  return a / 2;
}

let totalAbs = 0;
const rowsIn = {}; // top-half ink (y 1024..2048 in viewbox) etc.
let gxmin = 1e9, gxmax = -1e9, gymin = 1e9, gymax = -1e9;
let topInk = 0, botInk = 0;

for (const d of paths) {
  for (const sp of parseSubpaths(d)) {
    const a = area(sp);
    const absA = Math.abs(a);
    totalAbs += absA;
    // centroid y
    let ay = 0, ax = 0;
    for (let i = 0; i < sp.length - 1; i++) {
      const cross = sp[i][0]*sp[i+1][1] - sp[i+1][0]*sp[i][1];
      ax += (sp[i][0]+sp[i+1][0])*cross;
      ay += (sp[i][1]+sp[i+1][1])*cross;
    }
    if (a !== 0) { ax /= (6*a); ay /= (6*a); }
    for (const p of sp) {
      gxmin = Math.min(gxmin, p[0]); gxmax = Math.max(gxmax, p[0]);
      gymin = Math.min(gymin, p[1]); gymax = Math.max(gymax, p[1]);
    }
    // transform: x' = 0.1x ; y' = 2048 - 0.1y  (viewBox 2048, y-down)
    const vx = ay * 0.1;
    const vy = 2048 - ay * 0.1;
    if (vy >= 1024) topInk += absA; else botInk += absA;
  }
}

console.log("total ink area (svg units^2):", totalAbs.toExponential(3));
console.log("ink in TOP half (viewBox y>=1024):", (topInk/totalAbs*100).toFixed(2) + "%");
console.log("ink in BOTTOM half:", (botInk/totalAbs*100).toFixed(2) + "%");
console.log("raw glyph bounds x:", gxmin, "..", gxmax, " y:", gymin, "..", gymax);
console.log("viewBox bounds x:", (gxmin*0.1).toFixed(1), "..", (gxmax*0.1).toFixed(1),
            " y:", (2048-gymax*0.1).toFixed(1), "..", (2048-gymin*0.1).toFixed(1));
