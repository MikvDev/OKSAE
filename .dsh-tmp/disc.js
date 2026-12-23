// Correct measurement for the backed design: the mark sits on a graphite DISC,
// so contrast must be mark-vs-disc. Also characterise the disc vs the glass
// around it (visual integration) and check the disc is opaque.
import { loadPNG } from "./pngload.js";
const { W, H, bpp, stride, out } = loadPNG(process.argv[2]);
const px = (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]];

function srgb(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const lum = (r, g, b) => 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// mark pixels = brand green; disc = near-graphite (34,39,34) opaque
const isBrand = (r, g, b) => Math.abs(r - 0x7d) < 46 && Math.abs(g - 0x8a) < 46 && Math.abs(b - 0x50) < 46 && (g - b) > 26;
const isDisc = (r, g, b) => r < 70 && g < 75 && b < 70 && Math.abs(r - g) < 14 && Math.abs(g - b) < 16;

let xmin = W, xmax = -1, ymin = H, ymax = -1;
for (let y = 0; y < 140; y++) for (let x = 0; x < W; x++) {
  const [r, g, b] = px(x, y);
  if (isBrand(r, g, b)) { if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
}
console.log(`mark bbox x${xmin}..${xmax} (w ${xmax - xmin + 1})  y${ymin}..${ymax} (h ${ymax - ymin + 1})`);
const cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2;

// sample the disc: annulus just outside the mark but inside the disc
let dL = 0, dn = 0, mL = 0, mn = 0;
for (let y = 0; y < 140; y++) for (let x = 0; x < W; x++) {
  const [r, g, b] = px(x, y);
  const d = Math.hypot(x - cx, y - cy);
  if (isBrand(r, g, b)) { mL += lum(r, g, b); mn++; }
  else if (d > 17 && d < 30 && isDisc(r, g, b)) { dL += lum(r, g, b); dn++; }
}
console.log(`\nmark px ${mn}  mean lum ${(mL / mn).toFixed(4)}`);
console.log(`disc px ${dn}  mean lum ${(dL / dn).toFixed(4)}`);
console.log(`CONTRAST mark vs disc = ${ratio(mL / mn, dL / dn).toFixed(2)}:1`);

// disc radius + opacity check: sample the disc centre-ish ring and the glass ring
console.log(`\ndisc sample colors:`);
for (const [dx, dy, label] of [[0, 22, "right of mark"], [0, -22, "above mark"], [-24, 0, "left of mark"]]) {
  const [r, g, b] = px(Math.round(cx + dx), Math.round(cy + dy));
  console.log(`  ${label.padEnd(14)} (${Math.round(cx + dx)},${Math.round(cy + dy)}) = rgb(${r},${g},${b}) #${[r,g,b].map(v=>v.toString(16).padStart(2,"0")).join("")} lum ${lum(r,g,b).toFixed(3)}`);
}

// estimate the disc's extent along the row through its centre: find where near-graphite stops
let runStart = -1, runEnd = -1;
for (let x = Math.max(0, Math.round(cx) - 60); x <= Math.min(W - 1, Math.round(cx) + 60); x++) {
  const [r, g, b] = px(x, Math.round(cy));
  if (isDisc(r, g, b)) { if (runStart < 0) runStart = x; runEnd = x; }
}
console.log(`\nnear-graphite run through mark centre row: x ${runStart}..${runEnd} (width ${runEnd - runStart + 1}px)`);
const [br, bg2, bb] = px(Math.max(0, runStart - 6), Math.round(cy));
const [er, eg, eb] = px(Math.min(W - 1, runEnd + 6), Math.round(cy));
console.log(`glass just left  of disc: rgb(${br},${bg2},${bb}) lum ${lum(br,bg2,bb).toFixed(3)}`);
console.log(`glass just right of disc: rgb(${er},${eg},${eb}) lum ${lum(er,eg,eb).toFixed(3)}`);
const discL = dL / dn;
console.log(`disc vs surrounding glass luminance delta: ${Math.abs(discL - lum(br,bg2,bb)).toFixed(3)} / ${Math.abs(discL - lum(er,eg,eb)).toFixed(3)}`);
