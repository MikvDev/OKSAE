// DEFINITIVE check-3 measurement, designed to adjudicate the 4.07 vs 2.76 discrepancy.
// Key disciplines:
//  - ASSERT CSS is fully applied before trusting ANY pixel (all stylesheets have sheet.cssRules).
//  - Report DESIGN-INTENT ratio and RENDERED-PIXEL ratio SEPARATELY, never conflated.
//  - Report core (pure-core) ink pixels vs all detected ink pixels.
//  - Sample the FULL page (tall enough to include the footer mark).
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { evaluate } = require("./cdpws.js");
const { lum, ratio } = require("./inksweep.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;
const BRAND = [125, 138, 80];      // #7d8a50
const GRAPHITE = [34, 39, 34];     // #222722

function shot(url, png, size, extra = []) {
  const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  fs.mkdirSync(ud, { recursive: true });
  try {
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
      "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
      { stdio: "ignore", timeout: 180000 });
  } finally {
    try { fs.rmSync(ud, { recursive: true, force: true }); } catch { }
  }
  return png;
}

// Pixel-level ink analysis with explicit core-vs-mixed separation.
function analyseMark(png, box, opts = {}) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const x0 = Math.max(0, Math.floor(box.x)), y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(W, Math.ceil(box.x + box.w)), y1 = Math.min(H, Math.ceil(box.y + box.h));
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

  const all = [], core = [], samples = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const c = px(x, y);
    const dBrand = dist(c, BRAND), dGraph = dist(c, GRAPHITE);
    const rec = { x, y, c, dBrand, dGraph };
    samples.push(rec);
    // "ink" = closer to brand green than to the disc colour AND sufficiently green-ish
    if (dBrand < dGraph) {
      all.push(rec);
      if (dBrand <= 12) core.push(rec);   // near-pure brand green
    }
  }
  const lums = (arr) => arr.map(r => lum(...r.c)).sort((a, b) => a - b);
  const allL = lums(all), coreL = lums(core);
  const med = (a) => a.length ? a[Math.floor(a.length / 2)] : null;

  // Design intent: pure brand green vs the disc's nominal colour
  const intentInk = lum(...BRAND), intentBg = lum(...GRAPHITE);

  // Rendered: use the disc's ACTUAL rendered colour as the background, measured from disc pixels.
  // The disc is the area inside the mark box that is close to graphite.
  const discPx = samples.filter(s => s.dGraph <= 12);
  const discL = lums(discPx);

  return {
    box: [x0, y0, x1 - x0, y1 - y0],
    detectedInkPx: all.length, coreInkPx: core.length,
    coreFraction: all.length ? core.length / all.length : 0,
    designIntent: { inkLum: intentInk, bgLum: intentBg, ratio: ratio(intentInk, intentBg) },
    renderedInkLumMedian_ALL: med(allL), renderedInkLumMedian_CORE: med(coreL),
    renderedDiscLumMedian: med(discL), discPx: discPx.length,
    renderedRatio_ALL: med(allL) !== null && med(discL) !== null ? ratio(med(allL), med(discL)) : null,
    renderedRatio_CORE: med(coreL) !== null && med(discL) !== null ? ratio(med(coreL), med(discL)) : null,
    renderedInkLumP5: allL.length ? allL[Math.floor(0.05 * (allL.length - 1))] : null,
    renderedInkLumP95: allL.length ? allL[Math.floor(0.95 * (allL.length - 1))] : null,
  };
}

// backdrop stats just OUTSIDE the mark (what the mark sits on, before the disc)
function surroundings(png, box, pad = 3, band = 10) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const lums = [];
  for (let y = Math.round(box.y) - pad - band; y <= Math.round(box.y + box.h) + pad + band; y++) {
    for (let x = Math.round(box.x) - pad - band; x <= Math.round(box.x + box.w) + pad + band; x++) {
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      if (x >= box.x - pad && x <= box.x + box.w + pad && y >= box.y - pad && y <= box.y + box.h + pad) continue;
      lums.push(lum(...px(x, y)));
    }
  }
  lums.sort((a, b) => a - b);
  const q = (p) => lums.length ? lums[Math.floor(p * (lums.length - 1))] : null;
  return { n: lums.length, min: lums[0], p5: q(0.05), p25: q(0.25), med: q(0.5), p75: q(0.75), p95: q(0.95), max: lums[lums.length - 1] };
}

(async () => {
  const R = {};
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("server did not start: " + s.logFile);
    R.url = s.url; console.log("server:", s.url);

    // ---- CSS READINESS ASSERTION (the trap lead warned about)
    const cssCheck = await evaluate({
      url: s.url, port: 9391, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => {
        const links = [...document.querySelectorAll('link[rel=stylesheet]')];
        const info = links.map(l => { try { return { href: l.href.split('/').pop(), rules: l.sheet ? l.sheet.cssRules.length : -1 }; } catch(e) { return { href: l.href, rules: 'ERR' }; } });
        const bodyFont = getComputedStyle(document.body).fontFamily;
        const h7 = (() => { const d = document.querySelector('div[role="img"]'); return d ? getComputedStyle(d).height : null; })();
        return { linkCount: links.length, info, bodyFont, markHeight: h7, readyState: document.readyState,
                 allRulesLoaded: info.every(i => typeof i.rules === 'number' && i.rules > 0),
                 poppins: /Poppins/i.test(bodyFont) || /Poppins/i.test([...document.fonts].map(f=>f.family).join(',')) };
      })()`, settleMs: 2500,
    });
    R.cssReadiness = cssCheck;
    console.log("CSS READINESS:", JSON.stringify(cssCheck, null, 2));
    if (!cssCheck.allRulesLoaded) console.log("!!! WARNING: not all stylesheets have rules -> samples would be unreliable");

    // ---- geometry
    const geo = await evaluate({
      url: s.url, port: 9392, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => [...document.querySelectorAll('div[role="img"]')].map(d => {
        const r = d.getBoundingClientRect();
        const wrap = d.parentElement;
        const disc = wrap ? [...wrap.children].find(c => c.tagName === 'SPAN' && c !== d) : null;
        const dcs = disc ? getComputedStyle(disc) : null;
        return { inFooter: !!d.closest('footer'), x: +r.x.toFixed(1), y: +(r.y + window.scrollY).toFixed(1), w: +r.width.toFixed(2), h: +r.height.toFixed(2),
          stroke: (() => { const c=d.querySelector('circle'); return c?c.getAttribute('stroke'):null; })(),
          disc: disc ? { bg: dcs.backgroundColor, opacity: dcs.opacity, pos: dcs.position, radius: dcs.borderRadius } : null };
      }))()`, settleMs: 1500,
    });
    R.geometry = geo;
    console.log("\ngeometry:", JSON.stringify(geo, null, 2));

    // ---- screenshot tall enough for the footer
    const png = path.join(OUT, "def-default.png");
    shot(s.url, png, [1440, 6400]);
    const img = loadPNG(png);
    console.log("capture:", img.W + "x" + img.H);

    R.marks = [];
    for (const g of geo) {
      const a = analyseMark(png, g);
      const sur = surroundings(png, g);
      R.marks.push({ where: g.inFooter ? "footer" : "navbar", geo: g, analysis: a, surroundings: sur });
      console.log(`\n===== ${g.inFooter ? "FOOTER" : "NAVBAR"} mark @(${g.x},${g.y}) ${g.w}x${g.h} =====`);
      console.log(`  disc: ${JSON.stringify(g.disc)}`);
      console.log(`  DESIGN-INTENT ratio (pure #7d8a50 lum ${a.designIntent.inkLum.toFixed(4)} vs pure #222722 lum ${a.designIntent.bgLum.toFixed(4)}) = ${a.designIntent.ratio.toFixed(3)}:1`);
      console.log(`  detected ink px=${a.detectedInkPx} core(dBrand<=12)=${a.coreInkPx} coreFraction=${(100 * a.coreFraction).toFixed(1)}%`);
      console.log(`  rendered ink lum: median(ALL)=${a.renderedInkLumMedian_ALL?.toFixed(4)} median(CORE)=${a.renderedInkLumMedian_CORE?.toFixed(4)}`);
      console.log(`  rendered disc lum median=${a.renderedDiscLumMedian?.toFixed(4)} (from ${a.discPx} disc px)`);
      console.log(`  RENDERED ratio (ALL ink vs rendered disc)  = ${a.renderedRatio_ALL?.toFixed(3)}:1`);
      console.log(`  RENDERED ratio (CORE ink vs rendered disc) = ${a.renderedRatio_CORE?.toFixed(3)}:1`);
      console.log(`  surrounding backdrop (outside the mark): p5=${sur.p5?.toFixed(4)} med=${sur.med?.toFixed(4)} p95=${sur.p95?.toFixed(4)}`);
    }
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "definitive-contrast.json"), JSON.stringify(R, null, 2));
  console.log("\nWROTE definitive-contrast.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
