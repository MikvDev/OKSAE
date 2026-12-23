// Locate marks from the IMAGE itself (independent of CDP), then measure. This avoids any
// layout-state mismatch between the CDP viewport and the screenshot viewport.
const fs = require("fs"), path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum, ratio } = require("./inksweep.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

const BRAND = [125, 138, 80];   // #7d8a50
const GRAPH = [34, 39, 34];     // #222722
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

function analyse(png) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };

  // Find all pixels reasonably close to brand green. Require green dominance so the Hero's
  // forest video (which is also greenish) does not swamp the detector.
  const isInk = (c) => d(c, BRAND) < 55 && (c[1] - c[2]) > 30 && (c[1] - c[0]) > 3;
  const pts = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isInk(px(x, y))) pts.push([x, y]);
  if (!pts.length) return { error: "no ink pixels found" };

  // Cluster into marks by y-gaps
  pts.sort((a, b) => a[1] - b[1]);
  const clusters = []; let cur = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (pts[i][1] - cur[cur.length - 1][1] > 60) { clusters.push(cur); cur = []; }
    cur.push(pts[i]);
  }
  clusters.push(cur);

  const marks = clusters.map((cl, i) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of cl) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const centreY = Math.round(cy);
    const inFooter = centreY > H * 0.5;

    // --- ink statistics inside the bbox
    const inkLums = [], coreInk = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = px(x, y);
      if (isInk(c)) { inkLums.push(lum(...c)); if (d(c, BRAND) <= 12) coreInk.push(lum(...c)); }
    }
    // --- disc / backdrop: the disc is the area in the bbox NOT ink; measure its dominant colour
    const bgHist = new Map();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = px(x, y);
      if (isInk(c)) continue;
      const k = c.map(v => Math.round(v / 4) * 4).join(",");
      const e = bgHist.get(k) || { n: 0, c: k.split(",").map(Number) }; e.n++; bgHist.set(k, e);
    }
    const bgTop = [...bgHist.values()].sort((a, b) => b.n - a.n);
    const discMode = bgTop.length ? bgTop[0] : null;
    // --- surroundings OUTSIDE the bbox (glass / page)
    const surL = [];
    for (let y = y0 - 12; y <= y1 + 12; y++) for (let x = x0 - 12; x <= x1 + 12; x++) {
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) continue;
      surL.push(lum(...px(x, y)));
    }
    surL.sort((a, b) => a - b);
    const q = (arr, p) => arr.length ? arr[Math.floor(p * (arr.length - 1))] : null;
    const med = (arr) => arr.length ? arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)] : null;

    const inkAllMed = med(inkLums), inkCoreMed = med(coreInk);
    const discLum = discMode ? lum(...discMode.c) : null;
    // effective local background = the disc if it's much darker than surroundings (backing present), else surroundings
    const surMed = q(surL, 0.5);
    const backingPresent = discLum !== null && surMed !== null && (surMed - discLum) > 0.05;

    return {
      index: i, where: inFooter ? "footer" : "navbar",
      bbox: { x0, y0, x1, y1, w: bw, h: bh, cx, cy },
      inkPx: inkLums.length, coreInkPx: coreInk.length,
      coreFractionPct: inkLums.length ? (100 * coreInk.length / inkLums.length) : 0,
      inkLumMedianAll: inkAllMed, inkLumMedianCore: inkCoreMed,
      discModeColor: discMode ? "#" + discMode.c.map(v => v.toString(16).padStart(2, "0")).join("") : null,
      discModePx: discMode ? discMode.n : 0, discLum,
      surroundP5: q(surL, 0.05), surroundMed: surMed, surroundP95: q(surL, 0.95), surroundPx: surL.length,
      backingPresent,
      // (a) DESIGN INTENT: pure brand green vs pure graphite
      designIntentRatio: ratio(lum(...BRAND), lum(...GRAPH)),
      // (b1) RENDERED: all ink pixels vs the disc's rendered mode colour
      renderedVsDisc_ALL: discLum !== null && inkAllMed !== null ? ratio(inkAllMed, discLum) : null,
      // (b2) RENDERED: core ink only vs the disc's rendered mode colour
      renderedVsDisc_CORE: discLum !== null && inkCoreMed !== null ? ratio(inkCoreMed, discLum) : null,
      // (b3) RENDERED vs the actual surrounding backdrop (no-disc scenario / footer)
      renderedVsSurround_ALL: surMed !== null && inkAllMed !== null ? ratio(inkAllMed, surMed) : null,
      renderedVsSurround_p5: q(surL, 0.05) !== null && inkAllMed !== null ? ratio(inkAllMed, q(surL, 0.05)) : null,
      discVsSurroundRatio: discLum !== null && surMed !== null ? ratio(discLum, surMed) : null,
      bgHistTop: bgTop.slice(0, 6).map(e => ({ hex: "#" + e.c.map(v => v.toString(16).padStart(2, "0")).join(""), n: e.n, lum: +lum(...e.c).toFixed(4) })),
    };
  });
  return { image: png, size: [W, H], marks };
}

module.exports = { analyse };
if (require.main === module) {
  const r = analyse(process.argv[2] || path.join(OUT, "def-default.png"));
  console.log(JSON.stringify(r, null, 2));
}
