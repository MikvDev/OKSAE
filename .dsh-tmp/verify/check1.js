// CHECK 1: shape fidelity — render public/logo.svg via headless Edge, binarize, crop, normalize, IoU vs source alpha GT.
// Includes orientation sanity controls (flip / 90-rot must NOT score well) and a self-validation mode.
const fs = require("fs"), path = require("path");
const { shot, binarizeRender, bboxOf, normalize, iouFromGrid, dilate, ascii, loadPNG, OUT } = require("./harness.js");

const GT = JSON.parse(fs.readFileSync(path.join(OUT, "gt.json"), "utf8"));
const N = 256;
const TOL = 24;

function gtGrid(N2) {
  // Rebuild GT mask from the source PNG at the requested grid (independent of gt.json sampling).
  const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
  const img = loadPNG(SRC); const { W, bpp, stride, out } = img;
  const bb = GT.bbox; const bw = GT.bw, bh = GT.bh;
  const g = new Float32Array(N2 * N2);
  for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) {
    const sx = Math.min(W - 1, bb.x0 + Math.floor(((x + 0.5) * bw) / N2));
    const sy = Math.min(W - 1, bb.y0 + Math.floor(((y + 0.5) * bh) / N2));
    g[y * N2 + x] = out[sy * stride + sx * bpp + 3] >= 128 ? 1 : 0;
  }
  return g;
}

function renderSvgToGrid(svgPath, { size = 1024, bg = "#ffffff", bgrgb = [255, 255, 255], inline = true } = {}) {
  const svg = fs.readFileSync(svgPath, "utf8");
  const tmp = path.join(OUT, "render"); fs.mkdirSync(tmp, { recursive: true });
  const stem = path.basename(svgPath).replace(/[^\w.-]/g, "_");
  let html;
  if (inline) {
    const inlined = svg.replace(/<\?xml[^>]*\?>/g, "").replace(/<!DOCTYPE[^>]*>/gi, "");
    html = `<!doctype html><html><head><style>html,body{margin:0;padding:0;width:${size}px;height:${size}px;background:${bg};}
.art{width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;}
.art svg{width:${Math.round(size * 0.8)}px;height:${Math.round(size * 0.8)}px;display:block;}</style></head>
<body><div class="art">${inlined}</div></body></html>`;
  } else {
    fs.copyFileSync(svgPath, path.join(tmp, stem));
    html = `<!doctype html><html><head><style>html,body{margin:0;padding:0;width:${size}px;height:${size}px;background:${bg};}
img{width:${Math.round(size * 0.8)}px;height:${Math.round(size * 0.8)}px;display:block;margin:${Math.round(size * 0.1)}px;}</style></head>
<body><img src="${stem}"></body></html>`;
  }
  const hp = path.join(tmp, stem + (inline ? ".inline" : ".img") + ".html");
  fs.writeFileSync(hp, html);
  const png = path.join(tmp, stem + (inline ? ".inline" : ".img") + ".png");
  shot(hp, png, size);
  const R = binarizeRender(png, { bg: bgrgb, tol: TOL });
  const bb = bboxOf(R.mask, R.W, R.H);
  const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
  const cov = bb.empty ? 0 : (100 * bb.count) / (bw * bh);
  return { R, bb, bw, bh, cov, png, html: hp, raw: svg };
}

function evaluate(svgPath, opts = {}) {
  const N2 = opts.N || N;
  const r = renderSvgToGrid(svgPath, opts);
  const gt = gtGrid(N2);
  const rn = normalize(r.R.mask, r.R.W, r.R.H, r.bb, N2);
  const s = iouFromGrid(rn.g, gt, N2);
  // orientation controls
  const flipV = new Float32Array(N2 * N2), flipH = new Float32Array(N2 * N2), rot90 = new Float32Array(N2 * N2);
  for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) {
    flipV[y * N2 + x] = rn.g[(N2 - 1 - y) * N2 + x];
    flipH[y * N2 + x] = rn.g[y * N2 + (N2 - 1 - x)];
    rot90[y * N2 + x] = rn.g[(N2 - 1 - x) * N2 + y];
  }
  const iouFlipV = iouFromGrid(flipV, gt, N2).iou;
  const iouFlipH = iouFromGrid(flipH, gt, N2).iou;
  const iouRot90 = iouFromGrid(rot90, gt, N2).iou;
  // tolerance IoU (1 grid px ~ 1/256 of bbox)
  const dR = dilate(rn.g, N2, 1), dG = dilate(gt, N2, 1);
  let i1 = 0, u1 = 0;
  for (let k = 0; k < N2 * N2; k++) { const A = dR[k] >= 0.5 ? 1 : 0, B = dG[k] >= 0.5 ? 1 : 0; if (A & B) i1++; if (A | B) u1++; }
  const tolIou = u1 ? i1 / u1 : 0;
  let gtInk = 0; for (let k = 0; k < N2 * N2; k++) gtInk += gt[k];
  const gtCov = (100 * gtInk) / (N2 * N2);
  const rCov = (100 * s.ca) / (N2 * N2);
  return {
    N: N2, iou: s.iou, inter: s.inter, union: s.union, tolIou,
    renderCovGrid: rCov, gtCovGrid: gtCov,
    renderCovBbox: r.cov, gtCovBbox: GT.coveragePct,
    renderBbox: r.bb, renderBboxSize: [r.bw, r.bh],
    gtBbox: GT.bbox, gtBboxSize: [GT.bw, GT.bh],
    iouFlipV, iouFlipH, iouRot90,
    png: r.png, html: r.html,
    asciiRender: ascii(rn.g, N2), asciiGt: ascii(gt, N2),
  };
}

module.exports = { evaluate, gtGrid, renderSvgToGrid, N, GT };

// self-validation: build a synthetic "good" svg from the GT silhouette and confirm the scorer gives it high IoU
if (require.main === module) {
  const mode = process.argv[2] || "run";
  if (mode === "selftest") {
    // Build a "good" approximation: emit the GT mask as coarse pixel rects (guaranteed high IoU if harness is correct)
    const N2 = 128;
    const gt = gtGrid(N2);
    let rects = "";
    for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) if (gt[y * N2 + x]) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N2} ${N2}" width="1024" height="1024" fill="#7c8951">${rects}</svg>`;
    const p = path.join(OUT, "selftest-good.svg"); fs.writeFileSync(p, svg);
    const res = evaluate(p, { N: 256 });
    console.log("SELFTEST good-svg (GT pixel rects): IoU =", res.iou.toFixed(4), "tolIoU =", res.tolIou.toFixed(4));
    console.log("  renderCovGrid =", res.renderCovGrid.toFixed(2), "% gtCovGrid =", res.gtCovGrid.toFixed(2), "%");
    console.log("  orientation controls: flipV =", res.iouFlipV.toFixed(4), "flipH =", res.iouFlipH.toFixed(4), "rot90 =", res.iouRot90.toFixed(4));
    // negative control: a plain solid disc
    const disc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024"><circle cx="50" cy="50" r="50" fill="#7c8951"/></svg>`;
    const dp = path.join(OUT, "selftest-disc.svg"); fs.writeFileSync(dp, disc);
    const dres = evaluate(dp, { N: 256 });
    console.log("SELFTEST solid-disc negative control: IoU =", dres.iou.toFixed(4), "(must be clearly lower)");
    fs.writeFileSync(path.join(OUT, "selftest-result.json"), JSON.stringify({ good: res, disc: dres }, null, 2));
  } else {
    const res = evaluate(process.argv[2], { N: 256 });
    console.log(JSON.stringify({ ...res, asciiRender: undefined, asciiGt: undefined }, null, 2));
    console.log(res.asciiRender);
  }
}
