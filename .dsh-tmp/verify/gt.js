// Independent ground truth from the SOURCE PNG alpha channel.
// Writes: gt.json, gt-mask.pgm (binarized silhouette cropped to bbox), gt-crop.png (RGBA crop), gt-report.txt
const fs = require("fs"), path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";

const img = loadPNG(SRC);
const { W, H, ch, bpp, stride, out } = img;
console.log("decoded", { W, H, ch, bpp, stride });

// ---- 1. header sanity
const lines = [];
function log(s) { lines.push(s); console.log(s); }
log(`SOURCE: ${SRC}`);
log(`dimensions: ${W}x${H} ch=${ch} bpp=${bpp} stride=${stride}`);

// ---- 2. alpha histogram + RGB stats on opaque pixels
const alphaHist = new Array(256).fill(0);
let rgbSum = [0, 0, 0], rgbN = 0;
const rgbHist = new Map();
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const o = y * stride + x * bpp;
    const a = out[o + 3];
    alphaHist[a]++;
    if (a > 0) {
      const r = out[o], g = out[o + 1], b = out[o + 2];
      rgbSum[0] += r; rgbSum[1] += g; rgbSum[2] += b; rgbN++;
      if (a === 255) {
        const k = `${r},${g},${b}`;
        rgbHist.set(k, (rgbHist.get(k) || 0) + 1);
      }
    }
  }
}
const topRgb = [...rgbHist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
log(`alpha: a==0 count=${alphaHist[0]} a==255 count=${alphaHist[255]} total=${W * H}`);
log(`mean rgb over a>0: ${(rgbSum[0] / rgbN).toFixed(2)}, ${(rgbSum[1] / rgbN).toFixed(2)}, ${(rgbSum[2] / rgbN).toFixed(2)} (n=${rgbN})`);
log(`top fully-opaque rgb: ` + topRgb.map(([k, v]) => `${k} x${v}`).join(" | "));

// ---- 3. binarization. Threshold sweep to show sensitivity.
function bboxAt(thr) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, count = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (out[y * stride + x * bpp + 3] >= thr) {
      count++;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return { x0, y0, x1, y1, count };
}
for (const thr of [1, 8, 32, 64, 128, 200, 254, 255]) {
  const b = bboxAt(thr);
  const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
  log(`thr>${String(thr).padStart(3)}: bbox x${b.x0}..${b.x1} y${b.y0}..${b.y1} (${bw}x${bh}) ink=${b.count} cov=${(100 * b.count / (bw * bh)).toFixed(2)}%`);
}

// ---- 4. choose canonical threshold (antialiasing midpoint) = 128
const THR = 128;
const bb = bboxAt(THR);
const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1;
log(`CANONICAL thr>${THR}: bbox x${bb.x0}..${bb.x1} y${bb.y0}..${bb.y1} = ${bw}x${bh}, ink=${bb.count}, coverage=${(100 * bb.count / (bw * bh)).toFixed(3)}%`);
log(`bbox square? w=${bw} h=${bh} dw=${bw - bh}`);
log(`margin to canvas edge: left=${bb.x0} right=${W - 1 - bb.x1} top=${bb.y0} bottom=${H - 1 - bb.y1}`);

// ---- 5. grid-sample the binarized silhouette into a normalized NxN mask (checksum-able ground truth)
const N = 256;
const mask = new Uint8Array(N * N);
let maskInk = 0;
for (let gy = 0; gy < N; gy++) {
  for (let gx = 0; gx < N; gx++) {
    // sample the center of each grid cell mapped into the source bbox
    const sx = bb.x0 + Math.floor((gx + 0.5) * bw / N);
    const sy = bb.y0 + Math.floor((gy + 0.5) * bh / N);
    const v = out[sy * stride + sx * bpp + 3] >= THR ? 1 : 0;
    mask[gy * N + gx] = v; maskInk += v;
  }
}
log(`normalized ${N}x${N} mask ink=${maskInk} coverage=${(100 * maskInk / (N * N)).toFixed(3)}%`);

// ---- 6. radial/angular structure probes (independent re-derivation of the described shape)
const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
log(`bbox center=(${cx},${cy}) canvas center=(${(W - 1) / 2},${(H - 1) / 2})`);
const NB = 72; // 5-degree bins
const radialMax = new Array(NB).fill(0), radialMin = new Array(NB).fill(1e9), radialInk = new Array(NB).fill(0);
const RMAX = Math.ceil(Math.max(bw, bh) * 0.75);
for (let y = bb.y0; y <= bb.y1; y++) {
  for (let x = bb.x0; x <= bb.x1; x++) {
    if (out[y * stride + x * bpp + 3] < THR) continue;
    const dx = x - cx, dy = y - cy;
    const r = Math.hypot(dx, dy);
    let th = Math.atan2(dy, dx); if (th < 0) th += 2 * Math.PI;
    const bi = Math.min(NB - 1, Math.floor(th / (2 * Math.PI) * NB));
    if (r > radialMax[bi]) radialMax[bi] = r;
    if (r < radialMin[bi]) radialMin[bi] = r;
    radialInk[bi]++;
  }
}
const rOuterMax = Math.max(...radialMax), rOuterMin = Math.min(...radialMax);
log(`radial outer extent: max=${rOuterMax.toFixed(1)} min=${rOuterMax === 0 ? 0 : rOuterMin.toFixed(1)} (uniformity: ${(100 * rOuterMin / rOuterMax).toFixed(1)}% of max)`);
log(`radial outer extent per 5deg bin: ` + radialMax.map(v => v.toFixed(0)).join(","));

// inner "hole" probe: is there opaque ink near the center?
let centerHits = 0, centerProbe = 0;
for (let y = Math.floor(cy - 8); y <= Math.floor(cy + 8); y++) for (let x = Math.floor(cx - 8); x <= Math.floor(cx + 8); x++) {
  centerProbe++; if (out[y * stride + x * bpp + 3] >= THR) centerHits++;
}
log(`center 17x17 probe: ink=${centerHits}/${centerProbe} (${(100 * centerHits / centerProbe).toFixed(1)}%)`);

// ---- 7. rotation symmetry check: 45-degree rotational self-similarity of the mask
function rotateMask(m, N, deg) {
  const rad = deg * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad), outM = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - (N - 1) / 2, dy = y - (N - 1) / 2;
    const sx = Math.round(c * dx - s * dy + (N - 1) / 2), sy = Math.round(s * dx + c * dy + (N - 1) / 2);
    if (sx >= 0 && sx < N && sy >= 0 && sy < N) outM[y * N + x] = m[sy * N + sx];
  }
  return outM;
}
function iou(a, b) { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] & b[k]) i++; if (a[k] | b[k]) u++; } return u ? i / u : 0; }
log(`rot45 self-IoU: ${iou(mask, rotateMask(mask, N, 45)).toFixed(4)}`);
log(`rot90 self-IoU: ${iou(mask, rotateMask(mask, N, 90)).toFixed(4)}`);
log(`rot22.5 self-IoU: ${iou(mask, rotateMask(mask, N, 22.5)).toFixed(4)}`);

// ---- 8. write artifacts
fs.writeFileSync(path.join(OUT, "gt.json"), JSON.stringify({
  src: SRC, W, H, ch, thr: THR, bbox: bb, bw, bh,
  coveragePct: 100 * bb.count / (bw * bh),
  N, maskInk, maskCoveragePct: 100 * maskInk / (N * N),
  maskB64: Buffer.from(mask).toString("base64"),
  radialMax, centerHits, centerProbe,
}, null, 2));

// PGM of the normalized mask for eyeballing
const pgm = Buffer.concat([Buffer.from(`P5\n${N} ${N}\n255\n`), Buffer.from(mask.map(v => v ? 0 : 255))]);
fs.writeFileSync(path.join(OUT, "gt-mask.pgm"), pgm);

// ASCII art preview of the mask (64x32) for human sanity-check
const AW = 64, AH = 32;
let art = "";
for (let y = 0; y < AH; y++) {
  let row = "";
  for (let x = 0; x < AW; x++) {
    let n = 0, t = 0;
    for (let sy = 0; sy < N / AH; sy++) for (let sx = 0; sx < N / AW; sx++) { t++; n += mask[Math.floor(y * N / AH + sy) * N + Math.floor(x * N / AW + sx)]; }
    row += n / t > 0.5 ? "#" : (n / t > 0.15 ? "+" : ".");
  }
  art += row + "\n";
}
log("ASCII silhouette (gt, 64x32):\n" + art);
fs.writeFileSync(path.join(OUT, "gt-report.txt"), lines.join("\n"));
console.log("WROTE gt.json, gt-mask.pgm, gt-report.txt");
