// Render-and-compare harness: SVG/HTML -> headless Edge PNG -> binarize -> crop to content bbox -> normalize -> IoU
// Designed to be reusable for the real verification and testable on throwaway SVGs.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

let udCounter = 0;
function shot(htmlPath, pngPath, size) {
  const ud = path.join(os.tmpdir(), `edgever-${process.pid}-${++udCounter}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  const args = ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    "--hide-scrollbars", "--default-background-color=00000000",
    `--screenshot=${pngPath}`, `--window-size=${size},${size}`,
    "file:///" + htmlPath.replace(/\\/g, "/")];
  let err = "";
  try { execFileSync(EDGE, args, { stdio: ["ignore", "ignore", "pipe"], timeout: 120000 }); }
  catch (e) { err = String(e.stderr || e.message); }
  if (!fs.existsSync(pngPath)) throw new Error(`no screenshot produced. Edge stderr: ${err}`);
  return pngPath;
}

// ---- binarize a render: content = pixel differs from the background color significantly
// For renders we composite on a WHITE page; mark ink is dark => binarize on distance from white.
function binarizeRender(pngPath, { bg = [255, 255, 255], tol = 24 } = {}) {
  const img = loadPNG(pngPath);
  const { W, H, bpp, stride, out } = img;
  const mask = new Uint8Array(W * H);
  let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * stride + x * bpp;
    const d = Math.abs(out[o] - bg[0]) + Math.abs(out[o + 1] - bg[1]) + Math.abs(out[o + 2] - bg[2]);
    if (d > tol) { mask[y * W + x] = 1; n++; }
  }
  return { W, H, mask, ink: n, img };
}

function bboxOf(mask, W, H) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, count = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) {
    count++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (count === 0) return { x0: 0, y0: 0, x1: W - 1, y1: H - 1, count: 0, empty: true };
  return { x0, y0, x1, y1, count };
}

// Normalize a mask cropped to its bbox into an N x N grid using area (supersampled) sampling.
function normalize(mask, W, H, bb, N) {
  const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
  const g = new Float32Array(N * N);
  for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
    // sample a 3x3 supersample inside the cell for stability
    let acc = 0, tot = 0;
    for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
      const fx = bb.x0 + ((gx + (sx + 0.5) / 3) * bw) / N;
      const fy = bb.y0 + ((gy + (sy + 0.5) / 3) * bh) / N;
      const px = Math.min(W - 1, Math.max(0, Math.floor(fx)));
      const py = Math.min(H - 1, Math.max(0, Math.floor(fy)));
      tot++; acc += mask[py * W + px] ? 1 : 0;
    }
    g[gy * N + gx] = acc / tot;
  }
  return { g, N, bw, bh };
}

function iouFromGrid(a, b, N, thr = 0.5) {
  let inter = 0, uni = 0, ca = 0, cb = 0;
  for (let k = 0; k < N * N; k++) {
    const A = a[k] >= thr ? 1 : 0, B = b[k] >= thr ? 1 : 0;
    if (A & B) inter++;
    if (A | B) uni++;
    ca += A; cb += B;
  }
  return { iou: uni ? inter / uni : 0, inter, union: uni, ca, cb, N };
}

// Grid-level morphological dilation, used to measure boundary tolerance ("IoU at 1px tolerance").
function dilate(g, N, r) {
  const o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let m = 0;
    for (let dy = -r; dy <= r && !m; dy++) for (let dx = -r; dx <= r; dx++) {
      const yy = y + dy, xx = x + dx;
      if (yy >= 0 && yy < N && xx >= 0 && xx < N && g[yy * N + xx] >= 0.5) { m = 1; break; }
    }
    o[y * N + x] = m;
  }
  return o;
}

function ascii(g, N, AW = 64, AH = 32) {
  let art = "";
  for (let y = 0; y < AH; y++) {
    let row = "";
    for (let x = 0; x < AW; x++) {
      let n = 0, t = 0;
      for (let sy = 0; sy < N / AH; sy++) for (let sx = 0; sx < N / AW; sx++) { t++; n += g[Math.floor(y * N / AH + sy) * N + Math.floor(x * N / AW + sx)] >= 0.5 ? 1 : 0; }
      row += n / t > 0.5 ? "#" : (n / t > 0.15 ? "+" : ".");
    }
    art += row + "\n";
  }
  return art;
}

module.exports = { shot, binarizeRender, bboxOf, normalize, iouFromGrid, dilate, ascii, loadPNG, OUT, EDGE };

// ---- self-test / debug mode: throwaway SVG of our own, does the harness recover it?
if (require.main === module) {
  const N = 256;
  const tmp = path.join(OUT, "harness-selftest");
  fs.mkdirSync(tmp, { recursive: true });

  // Throwaway shape: NOT the logo. An asymmetric known pattern so a bad harness cannot pass:
  // a filled circle with a square bite out of the upper-right + a detached bar lower-left.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="40" fill="#111111"/>
  <rect x="62" y="8" width="40" height="40" fill="#ffffff"/>
  <rect x="5" y="82" width="26" height="12" fill="#111111"/>
</svg>`;
  const svgPath = path.join(tmp, "probe.svg");
  fs.writeFileSync(svgPath, svg);
  const html = `<!doctype html><html><body style="margin:0;background:#fff">
<img src="probe.svg" width="800" height="800"></body></html>`;
  const htmlPath = path.join(tmp, "probe.html");
  fs.writeFileSync(htmlPath, html);

  const png = path.join(tmp, "render.png");
  shot(htmlPath, png, 800);
  const R = binarizeRender(png);
  const bb = bboxOf(R.mask, R.W, R.H);
  console.log("render", R.W + "x" + R.H, "ink=" + R.ink, "bbox", JSON.stringify(bb));

  // Ground truth for the throwaway: rasterize the same geometry analytically at 256x256
  const gt = new Float32Array(N * N);
  // bbox of the throwaway artwork in the 0..100 user space: circle(10..90) + bar(5..31 x 82..94)
  // bbox = x 5..90, y 10..94
  const gx0 = 5, gy0 = 10, gx1 = 90, gy1 = 94;
  let gtInk = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ux = gx0 + ((x + 0.5) * (gx1 - gx0)) / N;
    const uy = gy0 + ((y + 0.5) * (gy1 - gy0)) / N;
    const inCircle = Math.hypot(ux - 50, uy - 50) <= 40;
    const inBite = ux >= 62 && uy <= 48;
    const inBar = ux >= 5 && ux <= 31 && uy >= 82 && uy <= 94;
    const v = (inCircle && !inBite) || inBar ? 1 : 0;
    gt[y * N + x] = v; gtInk += v;
  }
  const rn = normalize(R.mask, R.W, R.H, bb, N);
  const s = iouFromGrid(rn.g, gt, N);
  console.log("selftest IoU(render, analytic GT) =", s.iou.toFixed(4), JSON.stringify(s));
  console.log("gt ink%=", (100 * gtInk / (N * N)).toFixed(2), "render ink%=", (100 * s.ca / (N * N)).toFixed(2));
  // tolerance IoU
  const d1 = dilate(rn.g, N, 1), d2 = dilate(gt, N, 1);
  let inter1 = 0, uni1 = 0;
  for (let k = 0; k < N * N; k++) { const A = d1[k] >= 0.5 ? 1 : 0, B = d2[k] >= 0.5 ? 1 : 0; if (A & B) inter1++; if (A | B) uni1++; }
  console.log("selftest 1px-tolerant IoU =", (inter1 / uni1).toFixed(4));
  console.log(ascii(rn.g, N));
  // negative control: same harness, wrong GT (shifted) must score clearly lower
  const shifted = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) shifted[y * N + x] = gt[y * N + ((x + 20) % N)];
  console.log("negative-control (20px shifted GT) IoU =", iouFromGrid(rn.g, shifted, N).iou.toFixed(4));
}
