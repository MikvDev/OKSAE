// Correct measurement: mark (brand green) vs the graphite disc behind it,
// plus disc-vs-glass visual integration. Works from the ASCII-verified fact
// that the disc IS rendering (dark graphite mass behind the green mark).
import { loadPNG } from "./pngload.js";
const { W, H, bpp, stride, out } = loadPNG(process.argv[2]);
const px = (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]];

function srgb(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const lum = (r, g, b) => 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const X0 = 96, X1 = 142, Y0 = 26, Y1 = 70;
const isBrand = (r, g, b) => Math.abs(r - 0x7d) < 46 && Math.abs(g - 0x8a) < 46 && Math.abs(b - 0x50) < 46 && (g - b) > 26;
// disc = dark, low-saturation graphite-ish (the CSS is bg-graphite #222722, but it
// composites over glass / sits under the antialiased green, so allow a band)
const isDark = (r, g, b) => r < 110 && g < 115 && b < 110 && (Math.max(r, g, b) - Math.min(r, g, b)) < 40;

let mL = 0, mn = 0, dL = 0, dn = 0;
for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
  const [r, g, b] = px(x, y);
  if (isBrand(r, g, b)) { mL += lum(r, g, b); mn++; }
  else if (isDark(r, g, b)) { dL += lum(r, g, b); dn++; }
}
console.log(`brand-green mark px: ${mn}  mean lum ${(mL / mn).toFixed(4)}`);
console.log(`graphite disc   px: ${dn}  mean lum ${(dL / dn).toFixed(4)}`);
console.log(`\n==> CONTRAST mark vs disc = ${ratio(mL / mn, dL / dn).toFixed(2)}:1   (WCAG 1.4.11 wants >= 3.0)`);

// disc vs surrounding glass: how strong is the "patch" edge?
console.log(`\ndisc-vs-glass integration:`);
const ring = [];
for (const [dx, dy, label] of [[0, -24, "above"], [0, 24, "below"], [-26, 0, "left"], [26, 0, "right"]]) {
  const x = Math.round((X0 + X1) / 2 + dx), y = Math.round((Y0 + Y1) / 2 + dy);
  const [r, g, b] = px(x, y);
  ring.push({ label, lum: lum(r, g, b), hex: `#${[r,g,b].map(v=>v.toString(16).padStart(2,"0")).join("")}` });
  console.log(`  glass ${label.padEnd(6)} rgb(${r},${g},${b}) ${ring[ring.length-1].hex} lum ${lum(r,g,b).toFixed(3)}`);
}
const discMean = dL / dn;
const glassMean = ring.reduce((s, r) => s + r.lum, 0) / ring.length;
console.log(`\n  disc mean lum   ${discMean.toFixed(3)}`);
console.log(`  glass mean lum  ${glassMean.toFixed(3)}`);
console.log(`  edge delta      ${Math.abs(discMean - glassMean).toFixed(3)}  -> contrast disc-vs-glass ${ratio(discMean, glassMean).toFixed(2)}:1`);
