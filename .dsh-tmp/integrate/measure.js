// Measure the mark AS RENDERED in the real page screenshot: navbar + footer.
// Evidence: pixel geometry (fill of the 28px box) and ink color vs background.
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const png = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/page_top.png";
const im = loadPNG(png);
console.log("screenshot:", im.W + "x" + im.H, "ch", im.ch, "bpp", im.bpp);

const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

// Find brand-green ink: r,g,b close to #7d8a50 (125,138,80) allowing AA blending.
function isBrandish(c) {
  const [r, g, b] = c;
  return g > r && r > b && g - b > 25 && r > 60 && r < 210 && Math.abs(g - r) < 60;
}

// Scan whole image, record clusters. The navbar is near the top; footer near bottom.
let rows = new Map();
for (let y = 0; y < im.H; y++) {
  let n = 0;
  for (let x = 0; x < im.W; x++) if (isBrandish(px(x, y))) n++;
  if (n > 0) rows.set(y, n);
}
const ys = [...rows.keys()].sort((a, b) => a - b);
console.log("\nrows containing brand-green ink:", ys.length, "of", im.H);
if (ys.length) console.log("  y-range:", ys[0], "..", ys[ys.length - 1]);

// group contiguous row bands
const bands = [];
let cur = null;
for (const y of ys) {
  if (cur && y - cur.end <= 3) cur.end = y;
  else { cur = { start: y, end: y }; bands.push(cur); }
}
console.log("bands:", bands.map(b => `${b.start}-${b.end} (h=${b.end - b.start + 1})`).join(", "));

function boxFor(band) {
  let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1, n = 0;
  for (let y = band.start; y <= band.end; y++) for (let x = 0; x < im.W; x++) {
    if (isBrandish(px(x, y))) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y; }
  }
  return { n, mnX, mnY, mxX, mxY, w: mxX - mnX + 1, h: mxY - mnY + 1 };
}

console.log("\n=== per-band measurement ===");
bands.forEach((b, i) => {
  const bx = boxFor(b);
  // background = the modal color just outside the ink box
  const samples = [];
  for (let x = 0; x < im.W; x += 3) { const c = px(x, Math.max(0, bx.mnY - 6)); samples.push(c); }
  const counts = new Map();
  for (const c of samples) { const k = c.join(","); counts.set(k, (counts.get(k) || 0) + 1); }
  const bg = [...counts.entries()].sort((a, b2) => b2[1] - a[1])[0][0].split(",").map(Number);

  // most common ink color inside the box
  const ic = new Map();
  for (let y = bx.mnY; y <= bx.mxY; y++) for (let x = bx.mnX; x <= bx.mxX; x++) {
    const c = px(x, y); if (isBrandish(c)) { const k = c.join(","); ic.set(k, (ic.get(k) || 0) + 1); }
  }
  const topInk = [...ic.entries()].sort((a, b2) => b2[1] - a[1]).slice(0, 4);

  console.log(`\nband ${i + 1}: y ${b.start}-${b.end}`);
  console.log(`  ink bbox: ${bx.mnX},${bx.mnY} .. ${bx.mxX},${bx.mxY}  => ${bx.w}x${bx.h} px  (n=${bx.n})`);
  console.log(`  background above: ${hex(bg)}`);
  console.log(`  top ink colors: ${topInk.map(([k, n2]) => hex(k.split(",").map(Number)) + " x" + n2).join(", ")}`);
});

// Directly probe the known navbar mark location via the screenshot geometry:
console.log("\n=== explicit navbar/footer color probes ===");
function probe(name, x, y) { const c = px(x, y); console.log(`  ${name} (${x},${y}) = ${hex(c)}`); return c; }
console.log("page background sample (mid, should be ivory):");
probe("page", 720, 500);
console.log("footer background sample:");
probe("footer", 720, im.H - 60);
