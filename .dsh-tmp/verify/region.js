// Robust region/ink analysis: AUTO-DETECT the dominant background per row-band instead of assuming it,
// then measure how much non-background "logo ink" is present and where.
const fs = require("fs"), path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

function analyze(pngPath, { bands = null, tol = 30, verbose = true } = {}) {
  const img = loadPNG(pngPath);
  const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };

  // Row-band background detection: the modal color of each band is assumed to be the background.
  const report = { W, H, bands: [] };
  const scan = bands || [[0, Math.round(H * 0.12)], [Math.round(H * 0.12), Math.round(H * 0.75)], [Math.round(H * 0.75), H]];
  for (const [y0, y1] of scan) {
    const hist = new Map();
    for (let y = y0; y < y1; y += 2) for (let x = 0; x < W; x += 2) {
      const k = px(x, y).map(v => Math.round(v / 8) * 8).join(",");
      hist.set(k, (hist.get(k) || 0) + 1);
    }
    const top = [...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([k, n]) => ({ rgb: k.split(",").map(Number), n }));
    const bg = top[0].rgb;
    // now measure pixels that differ from bg
    let ink = 0, tot = 0, x0 = 1e9, y0b = 1e9, x1 = -1, y1b = -1;
    const inkHist = new Map();
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
      tot++;
      const p = px(x, y);
      const d = Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]);
      if (d > tol) {
        ink++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0b) y0b = y; if (y > y1b) y1b = y;
        // quantize foreground color but only count "colored" ink (not white text on dark, etc.)
        const k = p.map(v => Math.round(v / 16) * 16).join(",");
        inkHist.set(k, (inkHist.get(k) || 0) + 1);
      }
    }
    const topInk = [...inkHist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([k, n]) => ({ rgb: k.split(",").map(Number), n, hex: "#" + k.split(",").map(v => Number(v).toString(16).padStart(2, "0")).join("") }));
    const b = {
      yRange: [y0, y1], bg, bgHex: "#" + bg.map(v => v.toString(16).padStart(2, "0")).join(""),
      topBgCandidates: top, ink, tot, inkPctOfBand: (100 * ink) / tot,
      fgBbox: x1 < 0 ? null : [x0, y0b, x1, y1b],
      fgBboxSize: x1 < 0 ? null : [x1 - x0 + 1, y1b - y0b + 1],
      topInkColors: topInk,
    };
    report.bands.push(b);
    if (verbose) {
      console.log(`band y${y0}..${y1}: bg=${b.bgHex} rgb(${bg}) ink=${ink}/${tot} (${b.inkPctOfBand.toFixed(2)}% of band) fgBbox=${JSON.stringify(b.fgBbox)}`);
      console.log(`   top fg colors: ${topInk.map(t => `${t.hex}x${t.n}`).join(" ")}`);
    }
  }
  return report;
}

// Find the logo specifically: locate pixels close to the known brand colors, anywhere in the image.
function findBrandColor(pngPath, targets, tol = 40, verbose = true) {
  const img = loadPNG(pngPath); const { W, H, bpp, stride, out } = img;
  const res = [];
  for (const [name, hex] of Object.entries(targets)) {
    const h = hex.replace("#", "");
    const t = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    const rowCount = new Map();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = y * stride + x * bpp;
      if (Math.abs(out[o] - t[0]) <= tol && Math.abs(out[o + 1] - t[1]) <= tol && Math.abs(out[o + 2] - t[2]) <= tol) {
        n++; rowCount.set(y, (rowCount.get(y) || 0) + 1);
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    // cluster rows into vertical groups separated by >40 empty rows => distinct instances (navbar vs footer)
    const rows = [...rowCount.keys()].sort((a, b) => a - b);
    const clusters = [];
    for (const y of rows) {
      if (!clusters.length || y - clusters[clusters.length - 1].maxY > 40) clusters.push({ minY: y, maxY: y, n: 0 });
      const c = clusters[clusters.length - 1]; c.maxY = y; c.n += rowCount.get(y);
    }
    const r = { name, hex, tol, pixels: n, bbox: n ? [x0, y0, x1, y1] : null, clusters: clusters.map(c => ({ minY: c.minY, maxY: c.maxY, pixels: c.n })) };
    res.push(r);
    if (verbose) console.log(`color ${name} ${hex} (tol ${tol}): ${n} px, bbox=${JSON.stringify(r.bbox)}, vertical clusters=${JSON.stringify(r.clusters)}`);
  }
  return res;
}

module.exports = { analyze, findBrandColor };

if (require.main === module) {
  const p = process.argv[2];
  console.log("=== auto-band analysis:", path.basename(p), "===");
  analyze(p);
  console.log("\n=== brand-color search ===");
  findBrandColor(p, { logoGreen: "#7d8a50", sage: "#a4aa91", ivory: "#f1eee5", graphite: "#222722" });
}
