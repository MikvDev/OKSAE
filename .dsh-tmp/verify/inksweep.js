// Independent test of the claim: "no single ink colour solves the navbar, because the backdrop
// spans dark->bright. marfim fails on the bright end, graphite fails on the dark end, green fails both."
//
// Method: take the REAL backdrop luminance distribution immediately around the navbar mark from a
// real screenshot, then for EVERY candidate ink colour compute the fraction of backdrop pixels it
// reaches >= 3:1 against. If some single ink reaches >= 3:1 on ~100% of the backdrop, the claim is FALSE.
const fs = require("fs"), path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

function srgbLin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(r, g, b) { return 0.2126 * srgbLin(r) + 0.7152 * srgbLin(g) + 0.0722 * srgbLin(b); }
function ratio(l1, l2) { const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return (hi + 0.05) / (lo + 0.05); }

// Extract the navbar backdrop luminance distribution around a given mark box.
function backdropLums(png, box, { pad = 4, band = 12 } = {}) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const { x, y, w, h } = box;
  const lums = [];
  for (let yy = Math.round(y) - pad - band; yy <= Math.round(y + h) + pad + band; yy++) {
    for (let xx = Math.round(x) - pad - band; xx <= Math.round(x + w) + pad + band; xx++) {
      if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
      // skip the mark's own box
      if (xx >= x - pad && xx <= x + w + pad && yy >= y - pad && yy <= y + h + pad) continue;
      const o = yy * stride + xx * bpp;
      lums.push({ l: lum(out[o], out[o + 1], out[o + 2]), rgb: [out[o], out[o + 1], out[o + 2]] });
    }
  }
  return lums;
}

// For every grey/colour candidate ink, fraction of backdrop pixels reaching >= 3:1.
function inkSweep(backdrop) {
  const ls = backdrop.map(d => d.l);
  const total = ls.length;
  const results = [];
  // sweep a full range of greys and a set of plausible brand-ish hues
  const candidates = [];
  for (let v = 0; v <= 255; v += 5) candidates.push({ name: `grey ${v}`, rgb: [v, v, v] });
  // also sweep saturated colours at a few lightness levels to prove no hue wins
  for (let v = 0; v <= 255; v += 15) {
    candidates.push({ name: `red ${v}`, rgb: [v, 0, 0] });
    candidates.push({ name: `green ${v}`, rgb: [0, v, 0] });
    candidates.push({ name: `blue ${v}`, rgb: [0, 0, v] });
    candidates.push({ name: `white ${v}`, rgb: [v, v, 0] });
  }
  for (const c of candidates) {
    const cl = lum(...c.rgb);
    let pass = 0;
    for (const l of ls) if (ratio(cl, l) >= 3.0) pass++;
    results.push({ ...c, inkLum: cl, passFrac: pass / total, passPct: (100 * pass) / total });
  }
  results.sort((a, b) => b.passFrac - a.passFrac);
  return { total, best: results[0], top: results.slice(0, 8), worst: results[results.length - 1] };
}

// Named colours of interest
function evaluateNamed(backdrop, named) {
  const ls = backdrop.map(d => d.l);
  return named.map(([name, hex]) => {
    const h = hex.replace("#", "");
    const rgb = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    const cl = lum(...rgb);
    let pass = 0, ratios = [];
    for (const l of ls) { const r = ratio(cl, l); ratios.push(r); if (r >= 3) pass++; }
    ratios.sort((a, b) => a - b);
    const pct = (p) => ratios[Math.min(ratios.length - 1, Math.max(0, Math.floor(p * (ratios.length - 1))))];
    return { name, hex, inkLum: cl, passPct: (100 * pass) / ls.length, minRatio: ratios[0], p5: pct(0.05), median: pct(0.5), max: ratios[ratios.length - 1] };
  });
}

module.exports = { backdropLums, inkSweep, evaluateNamed, lum, ratio };

if (require.main === module) {
  const png = process.argv[2];
  const box = JSON.parse(process.argv[3]); // {x,y,w,h}
  const bd = backdropLums(png, box);
  console.log(`backdrop samples: ${bd.length}`);
  const ls = bd.map(d => d.l).sort((a, b) => a - b);
  const q = (p) => ls[Math.floor(p * (ls.length - 1))];
  console.log(`backdrop luminance: min=${ls[0].toFixed(3)} p5=${q(0.05).toFixed(3)} p25=${q(0.25).toFixed(3)} med=${q(0.5).toFixed(3)} p75=${q(0.75).toFixed(3)} p95=${q(0.95).toFixed(3)} max=${ls[ls.length - 1].toFixed(3)}`);
  console.log(`backdrop hex range: darkest=#${bd.reduce((a, b) => a.l < b.l ? a : b).rgb.map(v => v.toString(16).padStart(2, "0")).join("")} brightest=#${bd.reduce((a, b) => a.l > b.l ? a : b).rgb.map(v => v.toString(16).padStart(2, "0")).join("")}`);

  console.log("\n=== NAMED INK COLOURS ===");
  const named = evaluateNamed(bd, [["brand green", "#7d8a50"], ["sage", "#a4aa91"], ["ivory", "#f1eee5"], ["graphite", "#222722"], ["white", "#ffffff"], ["black", "#000000"]]);
  for (const n of named) console.log(`  ${n.name.padEnd(12)} ${n.hex} inkLum=${n.inkLum.toFixed(3)} pass>=3:1 on ${n.passPct.toFixed(1)}% of backdrop | minRatio=${n.minRatio.toFixed(2)} p5=${n.p5.toFixed(2)} med=${n.median.toFixed(2)} max=${n.max.toFixed(2)}`);

  console.log("\n=== BEST POSSIBLE SINGLE INK COLOUR (full sweep) ===");
  const sw = inkSweep(bd);
  console.log(`  best: ${sw.best.name} rgb(${sw.best.rgb}) inkLum=${sw.best.inkLum.toFixed(3)} -> passes 3:1 on ${sw.best.passPct.toFixed(1)}% of backdrop`);
  console.log("  top candidates:");
  for (const t of sw.top) console.log(`    ${t.name.padEnd(10)} passPct=${t.passPct.toFixed(1)}%`);
  console.log(`\n  VERDICT: ${sw.best.passPct >= 99 ? "a single ink colour CAN solve it -> opaque disc may be unnecessary" : "no single ink colour solves it -> backing treatment is justified"}`);
}
