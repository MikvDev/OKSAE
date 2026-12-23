// CORRECTED contrast methodology.
//
// The error to avoid: taking "dominant non-ink colour" over a window that includes the glass
// around the disc. That reports the GLASS as the background and understates the ratio (1.58:1).
// The right background for the mark's legibility is the pixels IMMEDIATELY BEHIND/AROUND the
// strokes, i.e. the local backdrop the eye integrates against.
//
// Method: for each ink pixel, find its nearest non-ink neighbours within a small radius (the
// local backdrop), take the median of those, and compute contrast per-ink-pixel against its own
// local backdrop. Report the distribution. Also report the disc-mode colour as the nominal bg.
const path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum, ratio } = require("./inksweep.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const BRAND = [125, 138, 80], GRAPH = [34, 39, 34];
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

function analyse(png, cx, cy, half, label) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const x0 = Math.max(0, Math.round(cx - half)), x1 = Math.min(W - 1, Math.round(cx + half));
  const y0 = Math.max(0, Math.round(cy - half)), y1 = Math.min(H - 1, Math.round(cy + half));
  const isInk = (c) => d(c, BRAND) < 60 && (c[1] - c[2]) > 25;

  // collect ink pixels and their own-local-backdrop luminance
  const inkLums = [], coreLums = [], localBg = [], perPixelRatios = [];
  let discCount = 0, glassCount = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = px(x, y);
    if (!isInk(c)) continue;
    // local backdrop: non-ink pixels within radius 2 (excluding any ink)
    const nb = [];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue;
      if (dx === 0 && dy === 0) continue;
      const nc = px(nx, ny);
      if (isInk(nc)) continue;
      nb.push(nc);
    }
    if (!nb.length) continue;
    const nbL = nb.map(c2 => lum(...c2)).sort((a, b) => a - b);
    const bgL = nbL[Math.floor((nbL.length - 1) / 2)];
    const il = lum(...c);
    inkLums.push(il); localBg.push(bgL);
    perPixelRatios.push(ratio(il, bgL));
    if (d(c, BRAND) <= 15) coreLums.push(il);
    // classify the local backdrop
    const nbNear = nb.filter(c2 => d(c2, GRAPH) < 25).length;
    if (nbNear > nb.length / 2) discCount++; else glassCount++;
  }
  perl: {
    // nominal: disc mode colour across the whole window
  }
  const hist = new Map();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = px(x, y);
    if (isInk(c)) continue;
    const k = c.map(v => Math.round(v / 4) * 4).join(",");
    const e = hist.get(k) || { n: 0, c: k.split(",").map(Number) }; e.n++; hist.set(k, e);
  }
  const modes = [...hist.values()].sort((a, b) => b.n - a.n);
  const hex = (c) => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
  const med = (arr) => { const a = [...arr].sort((p, q) => p - q); return a.length ? a[Math.floor(a.length / 2)] : null; };
  const pct = (arr, p) => { const a = [...arr].sort((x, y) => x - y); return a.length ? a[Math.floor(p * (a.length - 1))] : null; };

  // Which non-ink colour is the one closest to (adjacent to) the ink? Use the mode among pixels
  // that are within 3px of an ink pixel -> that is the effective backdrop of the artwork.
  const nearHist = new Map();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (isInk(px(x, y))) continue;
    let touches = false;
    for (let dy = -3; dy <= 3 && !touches; dy++) for (let dx = -3; dx <= 3; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < x0 || nx > x1 || ny < y0 || ny > y1) continue;
      if (isInk(px(nx, ny))) { touches = true; break; }
    }
    if (!touches) continue;
    const c = px(x, y);
    const k = c.map(v => Math.round(v / 4) * 4).join(",");
    const e = nearHist.get(k) || { n: 0, c: k.split(",").map(Number) }; e.n++; nearHist.set(k, e);
  }
  const nearModes = [...nearHist.values()].sort((a, b) => b.n - a.n);
  const effBg = nearModes.length ? nearModes[0] : null;

  return {
    label, window: `${x0},${y0}..${x1},${y1}`,
    inkPx: inkLums.length, corePx: coreLums.length,
    corePct: inkLums.length ? +(100 * coreLums.length / inkLums.length).toFixed(1) : 0,
    localBackdropIsDisc: discCount, localBackdropIsGlass: glassCount,
    designIntent: +ratio(lum(...BRAND), lum(...GRAPH)).toFixed(3),
    // effective backdrop = non-ink colour adjacent to the artwork
    effectiveBackdrop: effBg ? hex(effBg.c) : null,
    effectiveBackdropPx: effBg ? effBg.n : 0,
    effectiveBackdropLum: effBg ? lum(...effBg.c) : null,
    inkLumMedianALL: med(inkLums), inkLumMedianCORE: med(coreLums),
    renderedVsEffective_ALL: effBg ? +ratio(med(inkLums), lum(...effBg.c)).toFixed(3) : null,
    renderedVsEffective_CORE: effBg && coreLums.length ? +ratio(med(coreLums), lum(...effBg.c)).toFixed(3) : null,
    // per-pixel local contrast (most faithful to what the eye sees)
    perPixelRatio_min: pct(perPixelRatios, 0),
    perPixelRatio_p5: pct(perPixelRatios, 0.05),
    perPixelRatio_med: pct(perPixelRatios, 0.5),
    perPixelRatio_p95: pct(perPixelRatios, 0.95),
    perPixelRatio_max: pct(perPixelRatioRatios_max(perPixelRatios), 1),
    localBgMedian: med(localBg),
    topNonInk: modes.slice(0, 5).map(e => ({ hex: hex(e.c), n: e.n, lum: +lum(...e.c).toFixed(4) })),
    adjacentNonInk: nearModes.slice(0, 5).map(e => ({ hex: hex(e.c), n: e.n, lum: +lum(...e.c).toFixed(4) })),
  };
}
function perPixelRatioRatios_max(a) { return a; }

module.exports = { analyse };
if (require.main === module) {
  const png = process.argv[2], cx = +process.argv[3], cy = +process.argv[4], half = +(process.argv[5] || 20);
  console.log(JSON.stringify(analyse(png, cx, cy, half, process.argv[6] || "mark"), null, 2));
}
