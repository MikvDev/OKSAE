// Final footer + navbar measurement at the CORRECT locations, from real pixels.
// Footer mark: x=38, y=5601, 28x28 (brand green on graphite).
// Navbar mark: x=105, y=34, 28x28 (brand green on graphite disc over glass).
const path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum, ratio } = require("./inksweep.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const BRAND = [125, 138, 80], GRAPH = [34, 39, 34];
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

function measure(png, box, label) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const { x0, y0, w, h } = box;
  const x1 = x0 + w - 1, y1 = y0 + h - 1;
  const ink = [], core = [];
  const hist = new Map();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = px(x, y);
    const k = c.map(v => Math.round(v / 4) * 4).join(",");
    const e = hist.get(k) || { n: 0, c: k.split(",").map(Number) }; e.n++; hist.set(k, e);
    const db = d(c, BRAND);
    if (db < 60 && (c[1] - c[2]) > 25) { ink.push(c); if (db <= 15) core.push(c); }
  }
  // background: the dominant NON-ink colour in the box (the disc or the footer bg)
  const bgEntries = [...hist.values()].filter(e => !(d(e.c, BRAND) < 60 && (e.c[1] - e.c[2]) > 25))
    .sort((a, b) => b.n - a.n);
  const bg = bgEntries[0];
  // surrounding backdrop outside the box
  const sur = [];
  for (let dd = 4; dd <= 10; dd++) {
    for (let x = x0 - dd; x <= x1 + dd; x++) for (const y of [y0 - dd, y1 + dd]) if (x >= 0 && x < W && y >= 0 && y < H) sur.push(lum(...px(x, y)));
    for (let y = y0 - dd; y <= y1 + dd; y++) for (const x of [x0 - dd, x1 + dd]) if (x >= 0 && x < W && y >= 0 && y < H) sur.push(lum(...px(x, y)));
  }
  sur.sort((a, b) => a - b);
  const q = (p) => sur.length ? sur[Math.floor(p * (sur.length - 1))] : null;
  const med = (arr) => { const a = arr.map(c => lum(...c)).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null; };
  const hex = (c) => c ? "#" + c.map(v => v.toString(16).padStart(2, "0")).join("") : null;
  const R = {
    label, box: `${x0},${y0} ${w}x${h}`,
    inkPx: ink.length, corePx: core.length, corePct: ink.length ? +(100 * core.length / ink.length).toFixed(1) : 0,
    inkLumMedianALL: med(ink), inkLumMedianCORE: med(core),
    bgDominant: bg ? hex(bg.c) : null, bgDominantPx: bg ? bg.n : 0, bgLum: bg ? lum(...bg.c) : null,
    surroundP5: q(0.05), surroundMed: q(0.5), surroundP95: q(0.95),
    designIntent: +ratio(lum(...BRAND), lum(...GRAPH)).toFixed(3),
    renderedVsBgDominant_ALL: med(ink) !== null && bg ? +ratio(med(ink), lum(...bg.c)).toFixed(3) : null,
    renderedVsBgDominant_CORE: med(core) !== null && bg ? +ratio(med(core), lum(...bg.c)).toFixed(3) : null,
    renderedVsSurround_ALL: med(ink) !== null && q(0.5) !== null ? +ratio(med(ink), q(0.5)).toFixed(3) : null,
    renderedVsSurround_p5: med(ink) !== null && q(0.05) !== null ? +ratio(med(ink), q(0.05)).toFixed(3) : null,
  };
  return R;
}

const png = process.argv[2] || path.join(OUT, "mf-00.png");
console.log("image:", png);
const nav = measure(png, { x0: 105, y0: 34, w: 28, h: 28 }, "NAVBAR mark (x105,y34)");
const foot = measure(png, { x0: 38, y0: 5601, w: 28, h: 28 }, "FOOTER mark (x38,y5601)");
console.log("\n" + JSON.stringify({ nav, foot }, null, 2));
console.log("\n=== VERDICT ===");
console.log(`NAVBAR design-intent         : ${nav.designIntent}:1`);
console.log(`NAVBAR rendered (all ink px) : ${nav.renderedVsBgDominant_ALL}:1  ${nav.renderedVsBgDominant_ALL >= 3 ? "PASS" : "FAIL"}`);
console.log(`NAVBAR rendered (core ink)   : ${nav.renderedVsBgDominant_CORE}:1  ${nav.renderedVsBgDominant_CORE >= 3 ? "PASS" : "FAIL"}`);
console.log(`FOOTER design-intent         : ${foot.designIntent}:1`);
console.log(`FOOTER rendered (all ink px) : ${foot.renderedVsBgDominant_ALL}:1  ${foot.renderedVsBgDominant_ALL >= 3 ? "PASS" : "FAIL"}`);
console.log(`FOOTER rendered (core ink)   : ${foot.renderedVsBgDominant_CORE}:1  ${foot.renderedVsBgDominant_CORE >= 3 ? "PASS" : "FAIL"}`);
