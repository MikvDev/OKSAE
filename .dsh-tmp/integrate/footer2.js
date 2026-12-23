// Locate the footer mark precisely: scan the whole footer region with a loose green matcher.
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const im = loadPNG("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/live_9000.png");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

// Any pixel that is clearly greener than the neutral #222722 footer.
const isGreen = c => c[1] > c[0] + 3 && c[1] > c[2] + 8 && c[1] > 60;

const byY = new Map();
for (let y = 7700; y < im.H; y++) for (let x = 0; x < 900; x++) if (isGreen(px(x, y))) {
  if (!byY.has(y)) byY.set(y, []); byY.get(y).push(x);
}
const ys = [...byY.keys()].sort((a, b) => a - b);
console.log("rows with green ink in footer region:", ys.length);
if (ys.length) {
  console.log("y from", ys[0], "to", ys[ys.length - 1]);
  const clusters = [];
  let cur = null;
  for (const y of ys) { if (cur && y - cur.end <= 10) cur.end = y; else { cur = { start: y, end: y }; clusters.push(cur); } }
  for (const c of clusters) {
    let mnX = 1e9, mxX = -1, n = 0;
    const cc = new Map();
    for (let y = c.start; y <= c.end; y++) for (const x of byY.get(y) || []) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; const k = px(x, y).join(","); cc.set(k, (cc.get(k) || 0) + 1); }
    console.log(`\n  cluster y ${c.start}..${c.end} (h=${c.end - c.start + 1}) x ${mnX}..${mxX} (w=${mxX - mnX + 1}) px=${n}`);
    for (const [k, v] of [...cc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`     ${hex(k.split(",").map(Number))} x${v}`);
  }
}

// sample a vertical strip on the far left of the footer (where the logo+name sit)
console.log("\n=== left-edge color strip through footer (x=110) ===");
for (let y = 7800; y < 8700; y += 20) {
  const c = px(110, y);
  if (isGreen(c) || (c[0] > 60 && c[1] > 60)) console.log(`  y=${y} ${hex(c)}`);
}
