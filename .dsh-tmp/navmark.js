// Locate the navbar mark's pixels precisely (brand green hue) and compare the
// mark's own luminance with the local backdrop immediately around it.
import { loadPNG } from "./pngload.js";
const { W, H, bpp, stride, out } = loadPNG(process.argv[2]);
const px = (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]];

function srgb(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const lum = (r, g, b) => 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// brand green #7d8a50 -> hue ~ green-yellow, distinctly saturated vs the greige backdrop
function isBrand(r, g, b) {
  const dr = Math.abs(r - 0x7d), dg = Math.abs(g - 0x8a), db = Math.abs(b - 0x50);
  return dr < 46 && dg < 46 && db < 46 && (g - b) > 26 && (g - r) > 2;
}

let minx = W, maxx = -1, miny = H, maxy = -1, cnt = 0;
for (let y = 0; y < Math.min(140, H); y++) for (let x = 0; x < W; x++) {
  const [r, g, b] = px(x, y);
  if (isBrand(r, g, b)) { cnt++; if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
}
console.log(`navbar brand-green pixels in top 140 rows: ${cnt}`);
if (cnt) console.log(`mark bbox x ${minx}..${maxx} (w ${maxx - minx + 1})  y ${miny}..${maxy} (h ${maxy - miny + 1})`);

// mean luminance of mark pixels vs the immediate surrounding ring (backdrop)
let markL = 0, mn = 0, bgL = 0, bn = 0;
const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, R = Math.max(maxx - minx, maxy - miny) / 2 + 6;
for (let y = Math.max(0, miny - 4); y <= Math.min(H - 1, maxy + 4); y++) {
  for (let x = Math.max(0, minx - 4); x <= Math.min(W - 1, maxx + 4); x++) {
    const [r, g, b] = px(x, y);
    const L = lum(r, g, b);
    if (isBrand(r, g, b)) { markL += L; mn++; }
    else if (Math.hypot(x - cx, y - cy) > R) { bgL += L; bn++; }
  }
}
if (mn && bn) {
  const Lm = markL / mn, Lb = bgL / bn;
  console.log(`\nmark mean luminance  ${Lm.toFixed(4)}`);
  console.log(`local backdrop mean  ${Lb.toFixed(4)}  (${bn} px)`);
  console.log(`measured local contrast ratio = ${ratio(Lm, Lb).toFixed(2)}:1`);
}
