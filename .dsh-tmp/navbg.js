// Measure the REAL navbar backdrop behind the mark on the live site, and compute
// contrast there. Reproduces the integrator's caveat independently.
import { loadPNG } from "./pngload.js";
import fs from "fs";

function srgb(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(r, g, b) { return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b); }
function ratio(a, b) { const L1 = Math.max(a, b), L2 = Math.min(a, b); return (L1 + 0.05) / (L2 + 0.05); }

const img = loadPNG(process.argv[2]);
const { W, H, bpp, stride, out } = img;
const px = (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]];
console.log(`screenshot ${W}x${H}`);

// Brand green and sage
const GREEN = [0x7d, 0x8a, 0x50], SAGE = [0xa4, 0xaa, 0x91];
const Lg = lum(...GREEN), Ls = lum(...SAGE);

// Scan a horizontal band where the navbar sits (top ~16..90 px) and report the
// distribution of backdrop luminances + contrast for each logo color.
const y0 = parseInt(process.argv[3] || "20", 10), y1 = parseInt(process.argv[4] || "90", 10);
let minCg = 99, maxCg = 0, minCs = 99, maxCs = 0;
const samples = [];
for (let y = y0; y < Math.min(y1, H); y++) {
  for (let x = 0; x < W; x += 4) {
    const [r, g, b] = px(x, y);
    const L = lum(r, g, b);
    const cg = ratio(L, Lg), cs = ratio(L, Ls);
    if (cg < minCg) minCg = cg; if (cg > maxCg) maxCg = cg;
    if (cs < minCs) minCs = cs; if (cs > maxCs) maxCs = cs;
    samples.push({ r, g, b, L, cg });
  }
}
samples.sort((a, b) => a.L - b.L);
const q = (f) => samples[Math.min(samples.length - 1, Math.floor(f * samples.length))];
console.log(`\nnavbar band y=${y0}..${y1}, ${samples.length} samples`);
console.log(`backdrop luminance: min ${samples[0].L.toFixed(4)} (rgb ${samples[0].r},${samples[0].g},${samples[0].b})  max ${samples[samples.length-1].L.toFixed(4)} (rgb ${samples[samples.length-1].r},${samples[samples.length-1].g},${samples[samples.length-1].b})`);
console.log(`darkest backdrop  #${samples[0].r.toString(16).padStart(2,"0")}${samples[0].g.toString(16).padStart(2,"0")}${samples[0].b.toString(16).padStart(2,"0")}, lightest #${samples[samples.length-1].r.toString(16).padStart(2,"0")}${samples[samples.length-1].g.toString(16).padStart(2,"0")}${samples[samples.length-1].b.toString(16).padStart(2,"0")}`);
console.log(`\ncontrast of BRAND #7d8a50 over this band: ${minCg.toFixed(2)}:1 .. ${maxCg.toFixed(2)}:1`);
console.log(`contrast of SAGE  #a4aa91 over this band: ${minCs.toFixed(2)}:1 .. ${maxCs.toFixed(2)}:1`);
for (const f of [0.05, 0.25, 0.5, 0.75, 0.95]) {
  const s = q(f);
  console.log(`  p${String(Math.round(f*100)).padStart(2)} backdrop #${s.r.toString(16).padStart(2,"0")}${s.g.toString(16).padStart(2,"0")}${s.b.toString(16).padStart(2,"0")}  brand ${s.cg.toFixed(2)}:1  sage ${ratio(s.L, Ls).toFixed(2)}:1`);
}
const below = samples.filter((s) => s.cg < 3).length / samples.length;
console.log(`\nfraction of navbar band where brand green is BELOW 3:1: ${(below * 100).toFixed(1)}%`);
