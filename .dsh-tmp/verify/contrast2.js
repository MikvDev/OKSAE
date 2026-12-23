// Authoritative mark geometry + per-mark local contrast on a served URL, via CDP.
// Reports navbar and footer SEPARATELY: mark box, the real backdrop pixels around it,
// median and 5th-percentile local contrast (WCAG).
const fs = require("fs"), path = require("path");
const { evaluate } = require("./cdpws.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

function srgbLin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(r, g, b) { return 0.2126 * srgbLin(r) + 0.7152 * srgbLin(g) + 0.0722 * srgbLin(b); }
function ratio(l1, l2) { const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return (hi + 0.05) / (lo + 0.05); }

async function geometry(url, port) {
  return evaluate({
    url, port,
    waitFor: `document.querySelectorAll('div[role="img"]').length`,
    expression: `(() => [...document.querySelectorAll('div[role="img"]')].map(d => {
      const r = d.getBoundingClientRect();
      const c = d.querySelector('circle');
      const p = [...d.querySelectorAll('path')].find(x => (x.getAttribute('d')||'').startsWith('M966 1732'));
      const m = d.querySelector('mask');
      return { inFooter: !!d.closest('footer'),
        x: +r.x.toFixed(1), y: +(r.y + window.scrollY).toFixed(1), w: +r.width.toFixed(2), h: +r.height.toFixed(2),
        display: getComputedStyle(d).display, computedWH: [getComputedStyle(d).width, getComputedStyle(d).height],
        stroke: c ? c.getAttribute('stroke') : null, circleR: c ? c.getAttribute('r') : null,
        pathFill: p ? p.getAttribute('fill') : null, fillRule: p ? p.getAttribute('fill-rule') : null,
        maskId: m ? m.id : null, treeLen: p ? p.getAttribute('d').length : 0,
        ariaLabel: d.getAttribute('aria-label'), className: d.className };
    }))()`,
    settleMs: 2500,
  });
}

// Measure local contrast: sample a ring of backdrop pixels just OUTSIDE the mark, and the
// mark's own ink luminance; report ratio for median backdrop and the 5th percentile (worst case).
function localContrast(png, g) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const mx = Math.max(0, Math.round(g.x)), my = Math.max(0, Math.round(g.y));
  const mw = Math.round(g.w), mh = Math.round(g.h);
  // backdrop samples: a frame around the mark, 4..10 px outside
  const backdrops = [];
  for (let d = 4; d <= 10; d++) {
    for (let x = mx - d; x <= mx + mw + d; x++) {
      const yy1 = my - d, yy2 = my + mh + d;
      if (yy1 >= 0 && yy1 < H && x >= 0 && x < W) backdrops.push(px(x, yy1));
      if (yy2 >= 0 && yy2 < H && x >= 0 && x < W) backdrops.push(px(x, yy2));
    }
    for (let y = my - d; y <= my + mh + d; y++) {
      const xx1 = mx - d, xx2 = mx + mw + d;
      if (xx1 >= 0 && xx1 < W && y >= 0 && y < H) backdrops.push(px(xx1, y));
      if (xx2 >= 0 && xx2 < W && y >= 0 && y < H) backdrops.push(px(xx2, y));
    }
  }
  // mark ink samples: pixels inside the box that match the shipped brand colour
  const inks = [];
  for (let y = my; y < Math.min(H, my + mh); y++) for (let x = mx; x < Math.min(W, mx + mw); x++) {
    const [r, gg, b] = px(x, y);
    if (Math.abs(r - 125) <= 26 && Math.abs(gg - 138) <= 26 && Math.abs(b - 80) <= 26) inks.push([r, gg, b]);
  }
  const bl = backdrops.map(c => lum(...c)).sort((a, b) => a - b);
  const il = inks.map(c => lum(...c)).sort((a, b) => a - b);
  const pct = (arr, p) => arr.length ? arr[Math.min(arr.length - 1, Math.max(0, Math.floor(p * (arr.length - 1))))] : null;
  const markLum = il.length ? pct(il, 0.5) : null;
  const bgMed = pct(bl, 0.5), bgP5 = pct(bl, 0.05), bgP95 = pct(bl, 0.95);
  // worst case = 5th percentile backdrop luminance vs mark luminance
  return {
    markPx: inks.length, backdropPx: backdrops.length,
    markLum, bgMed, bgP5, bgP95,
    ratioMedian: markLum !== null && bgMed !== null ? ratio(markLum, bgMed) : null,
    ratioWorstP5: markLum !== null && bgP5 !== null ? ratio(markLum, bgP5) : null,
    ratioWorstP95: markLum !== null && bgP95 !== null ? ratio(markLum, bgP95) : null,
    bgMin: bl.length ? bl[0] : null, bgMax: bl.length ? bl[bl.length - 1] : null,
  };
}

module.exports = { geometry, localContrast, lum, ratio };

if (require.main === module) {
  const url = process.argv[2]; const png = process.argv[3]; const port = Number(process.argv[4] || 9360);
  (async () => {
    const geo = await geometry(url, port);
    console.log("mark geometry:", JSON.stringify(geo, null, 2));
    const out = { url, geo, contrast: [] };
    for (const g of geo) {
      const c = localContrast(png, g);
      out.contrast.push({ where: g.inFooter ? "footer" : "navbar", ...c });
      console.log(`\n${g.inFooter ? "FOOTER" : "NAVBAR"} mark @(${g.x},${g.y}) ${g.w}x${g.h}`);
      console.log(`  stroke=${g.stroke} pathFill=${g.pathFill} fillRule=${g.fillRule}`);
      console.log(`  mark ink px=${c.markPx} markLum=${c.markLum === null ? "n/a" : c.markLum.toFixed(4)}`);
      console.log(`  backdrop px=${c.backdropPx} lum min=${c.bgMin?.toFixed(4)} p5=${c.bgP5?.toFixed(4)} med=${c.bgMed?.toFixed(4)} p95=${c.bgP95?.toFixed(4)} max=${c.bgMax?.toFixed(4)}`);
      console.log(`  contrast median=${c.ratioMedian?.toFixed(3)}:1  worst(p5)=${c.ratioWorstP5?.toFixed(3)}:1  worst(p95)=${c.ratioWorstP95?.toFixed(3)}:1`);
    }
    fs.writeFileSync(path.join(OUT, "contrast-measured.json"), JSON.stringify(out, null, 2));
    console.log("\nWROTE contrast-measured.json");
  })().catch(e => { console.error("ERR", e.message); process.exit(1); });
}
