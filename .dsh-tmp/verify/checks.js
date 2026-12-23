// Checks 2/3/4 tooling, pre-built and debugged before the real artifact arrives.
// Check 2: stipple-trace regression (logo.svg vs the bad original attachment)
// Check 3: integration on white + graphite backgrounds with currentColor -> sage
// Check 4: component contract of BrandMark.tsx
const fs = require("fs"), path = require("path"), os = require("os");
const { shot, binarizeRender, bboxOf, normalize, iouFromGrid, dilate, ascii, loadPNG, OUT } = require("./harness.js");

const ATTACH = "C:/Users/ResTIC55/.dsh/attachments/v1/files/63/63b0cf0befb119bce88f9eb36bded8011a972e6603ba4a0a267ef11d1c862b98/Gemini_Generated_Image_cf16a2d3992ee541.svg";
const LOGO = "C:/Users/ResTIC55/Documents/OKSAE/public/logo.svg";
const BRAND = "C:/Users/ResTIC55/Documents/OKSAE/src/components/ui/BrandMark.tsx";

// ---------- CHECK 2: stipple-trace regression ----------
function check2() {
  const out = { name: "CHECK 2: stipple-trace regression", pass: null, detail: [] };
  const d = (s) => { out.detail.push(s); console.log(s); };
  if (!fs.existsSync(LOGO)) { out.pass = false; d("FAIL: public/logo.svg does not exist"); return out; }
  const a = fs.readFileSync(ATTACH, "utf8"), l = fs.readFileSync(LOGO, "utf8");
  const count = (s, re) => (s.match(re) || []).length;
  const m = {
    attachment: {
      bytes: a.length, path: count(a, /<path\b/g), rect: count(a, /<rect\b/g), circle: count(a, /<circle\b/g),
      image: count(a, /<image\b/g), doctype: count(a, /<!DOCTYPE/gi), black: count(a, /#000000/gi),
      ptWidth: count(a, /(?:width|height)\s*=\s*"[^"]*pt"/gi), viewBox: (a.match(/viewBox="([^"]*)"/) || [])[1] || null,
    },
    logo: {
      bytes: l.length, path: count(l, /<path\b/g), rect: count(l, /<rect\b/g), circle: count(l, /<circle\b/g),
      ellipse: count(l, /<ellipse\b/g), poly: count(l, /<polygon\b|<polyline\b/g), g: count(l, /<g\b/g),
      image: count(l, /<image\b/g), doctype: count(l, /<!DOCTYPE/gi), black: count(l, /#000000/gi),
      ptWidth: count(l, /(?:width|height)\s*=\s*"[^"]*pt"/gi), viewBox: (l.match(/viewBox="([^"]*)"/) || [])[1] || null,
      width: (l.match(/\bwidth\s*=\s*"([^"]*)"/) || [])[1] || null,
      height: (l.match(/\bheight\s*=\s*"([^"]*)"/) || [])[1] || null,
      hexColors: [...new Set((l.match(/#[0-9a-fA-F]{3,8}\b/g) || []))],
      urlRefs: count(l, /url\(/g), hrefRefs: count(l, /xlink:href|href\s*=/g),
    },
    totalElements: count(l, /<(path|rect|circle|ellipse|polygon|polyline|line)\b/g),
  };
  d("attachment: " + JSON.stringify(m.attachment));
  d("logo.svg  : " + JSON.stringify(m.logo));
  d("logo.svg total drawable elements = " + m.totalElements);

  const checks = [];
  const add = (cond, msg) => { checks.push({ ok: !!cond, msg }); d((cond ? "  ok  " : "  FAIL") + " " + msg); };
  add(m.logo.path < m.attachment.path / 2, `path count sane: logo=${m.logo.path} vs attachment=${m.attachment.path} (need < ${m.attachment.path / 2})`);
  add(m.totalElements <= 60, `total drawable elements <= 60 (got ${m.totalElements}); brief targets a tidy file`);
  add(m.logo.black === 0, `no #000000 in logo.svg (got ${m.logo.black})`);
  add(m.logo.image === 0, `no <image> in logo.svg (got ${m.logo.image})`);
  add(m.logo.doctype === 0, `no <!DOCTYPE> in logo.svg (got ${m.logo.doctype})`);
  add(m.logo.ptWidth === 0, `no width in "pt" (got ${m.logo.ptWidth})`);
  add(m.logo.hrefRefs === 0 && m.logo.urlRefs === 0, `self-contained: no href/url() refs (href=${m.logo.hrefRefs} url=${m.logo.urlRefs})`);
  add(m.logo.hexColors.length <= 1, `at most one hex color in logo.svg (got ${JSON.stringify(m.logo.hexColors)})`);
  add(m.logo.viewBox && /^[\d.\-\s]+$/.test(m.logo.viewBox), `viewBox numeric and square-ish: "${m.logo.viewBox}"`);
  const vb = (m.logo.viewBox || "").trim().split(/\s+/).map(Number);
  if (vb.length === 4) add(Math.abs(vb[2] - vb[3]) < 1e-6, `viewBox tight/square: ${vb[2]}x${vb[3]}`);
  // literal identity check against the bad trace
  add(a.trim() !== l.trim(), "logo.svg is not a byte-copy of the attachment");
  out.metrics = m;
  out.pass = checks.every(c => c.ok);
  return out;
}

// ---------- CHECK 3: integration on two backgrounds ----------
function check3() {
  const out = { name: "CHECK 3: integration visibility on white + graphite", pass: null, detail: [] };
  const d = (s) => { out.detail.push(s); console.log(s); };
  if (!fs.existsSync(LOGO)) { out.pass = false; d("FAIL: public/logo.svg missing"); return out; }
  let svg = fs.readFileSync(LOGO, "utf8");
  // inline the SVG into the host page, replacing any hardcoded fill so currentColor governs
  const inline = svg
    .replace(/<\?xml[^>]*\?>/g, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/\sfill="(#[0-9a-fA-F]{3,8})"/g, ' fill="currentColor"');

  const tmp = path.join(OUT, "integration"); fs.mkdirSync(tmp, { recursive: true });
  const cases = [
    { id: "white", bg: "#ffffff", fg: "#a4aa91", bgrgb: [255, 255, 255] },
    { id: "graphite", bg: "#222722", fg: "#a4aa91", bgrgb: [0x22, 0x27, 0x22] },
  ];
  const results = [];
  for (const c of cases) {
    const html = `<!doctype html><html><head><style>
html,body{margin:0;padding:0;width:800px;height:800px;background:${c.bg};color:${c.fg};}
.wrap{width:800px;height:800px;display:flex;align-items:center;justify-content:center;}
.wrap svg{width:640px;height:640px;display:block;}
</style></head><body><div class="wrap">${inline}</div></body></html>`;
    const hp = path.join(tmp, `${c.id}.html`); fs.writeFileSync(hp, html);
    const png = path.join(tmp, `${c.id}.png`);
    shot(hp, png, 800);
    const R = binarizeRender(png, { bg: c.bgrgb, tol: 24 });
    const bb = bboxOf(R.mask, R.W, R.H);
    const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
    const cov = bb.empty ? 0 : (100 * bb.count) / (bw * bh);
    const covCanvas = (100 * R.ink) / (R.W * R.H);
    d(`${c.id}: render ${R.W}x${R.H} ink=${R.ink} bbox=${bb.x0},${bb.y0}..${bb.x1},${bb.y1} (${bw}x${bh}) coverage_in_bbox=${cov.toFixed(2)}% coverage_full_canvas=${covCanvas.toFixed(2)}%`);
    // min/max luminance of the rendered mark: proves contrast against THIS bg
    const img = R.img; let lumInk = [];
    for (let y = 0; y < R.H; y += 3) for (let x = 0; x < R.W; x += 3) {
      const o = y * img.stride + x * img.bpp;
      if (R.mask[y * R.W + x]) lumInk.push(0.2126 * img.out[o] + 0.7152 * img.out[o + 1] + 0.0722 * img.out[o + 2]);
    }
    lumInk.sort((a, b) => a - b);
    const bgLum = 0.2126 * c.bgrgb[0] + 0.7152 * c.bgrgb[1] + 0.0722 * c.bgrgb[2];
    const medLum = lumInk.length ? lumInk[Math.floor(lumInk.length / 2)] : 0;
    const contrast = (Math.max(bgLum, medLum) + 0.05) / (Math.min(bgLum, medLum) + 0.05);
    d(`${c.id}: bg_luminance=${bgLum.toFixed(1)} mark_median_luminance=${medLum.toFixed(1)} contrast_ratio=${contrast.toFixed(2)}:1`);
    results.push({ ...c, cov, covCanvas, bb, ink: R.ink, bgLum, medLum, contrast, visible: cov > 3 });
    // alpha of the rendered mark vs background: detect "vanishing" (mark same color as bg)
    if (cov < 3) d(`  >>> FAIL: mark covers only ${cov.toFixed(2)}% of its bbox on ${c.id} background (need > 3%)`);
    if (contrast < 1.5) d(`  >>> FAIL: contrast only ${contrast.toFixed(2)}:1 against ${c.id} background — mark is not legible`);
    fs.writeFileSync(path.join(tmp, `${c.id}.ascii.txt`), ascii(normalize(R.mask, R.W, R.H, bb, 256).g, 256));
  }
  out.results = results;
  out.pass = results.every(r => r.cov > 3 && r.contrast >= 1.5);
  return out;
}

// ---------- CHECK 4: component contract ----------
function check4() {
  const out = { name: "CHECK 4: BrandMark.tsx component contract", pass: null, detail: [] };
  const d = (s) => { out.detail.push(s); console.log(s); };
  if (!fs.existsSync(BRAND)) { out.pass = false; d("FAIL: BrandMark.tsx missing"); return out; }
  const s = fs.readFileSync(BRAND, "utf8");
  d("--- file source ---\n" + s + "\n--- end source ---");
  const checks = [];
  const add = (cond, msg) => { checks.push({ ok: !!cond, msg }); d((cond ? "  ok  " : "  FAIL") + " " + msg); };
  add(/export\s+default\s+function/.test(s) || /export\s+default\s+\w+/.test(s), "has a default export");
  add(/className\s*=\s*""/.test(s), 'props `{ className?: string }` defaults className to ""');
  add(/className\??\s*:\s*string/.test(s), "className typed as string");
  add(/currentColor/.test(s), "uses currentColor");
  add(!/(fill|stroke)\s*=\s*["'](#[0-9a-fA-F]{3,8}|rgb|hsl)/i.test(s), "no hardcoded hex/rgb/hsl fill or stroke");
  add(!/#[0-9a-fA-F]{3,8}\b/.test(s), "no hex color literal anywhere in the component");
  add(/aria-hidden\s*=\s*["']true["']/.test(s), 'aria-hidden="true"');
  add(/focusable\s*=\s*["']false["']/.test(s), 'focusable="false"');
  add(/export\s+default/.test(s), "default export present (dedup)");
  out.pass = checks.every(c => c.ok);
  out.checks = checks;
  return out;
}

module.exports = { check2, check3, check4, ATTACH, LOGO, BRAND };

if (require.main === module) {
  const which = process.argv[2] || "all";
  const res = [];
  if (which === "all" || which === "2") res.push(check2());
  if (which === "all" || which === "3") res.push(check3());
  if (which === "all" || which === "4") res.push(check4());
  console.log("\n=== SUMMARY (pre-flight) ===");
  for (const r of res) console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}`);
  fs.writeFileSync(path.join(OUT, "preflight-checks.json"), JSON.stringify(res, null, 2));
}
