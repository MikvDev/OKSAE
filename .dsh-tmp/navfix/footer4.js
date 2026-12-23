// Correct footer background: sample ONLY the pixels immediately inside/around the mark,
// excluding the whole window's other content (signature text, border).
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const im = loadPNG("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix/viewport_footer.png");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

// Locate the footer mark: find the green ring's bounding box, then sample the graphite
// pixels INSIDE the ring (which is the true adjacent background for the tree).
let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1;
const greens = [];
for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
  const c = px(x, y);
  if (Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2]) {
    greens.push([x, y]); if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y;
  }
}
console.log(`footer mark ink bbox ${mnX},${mnY}..${mxX},${mxY} (${mxX - mnX + 1}x${mxY - mnY + 1}), ink px ${greens.length}`);
const cx = (mnX + mxX) / 2, cy = (mnY + mxY) / 2, R = (mxX - mnX + 1) / 2;
console.log(`center ${cx},${cy} radius ${R}`);

// Adjacent background = graphite pixels within the ring area (distance < R), excluding green ink.
const cnt = new Map();
for (let y = Math.floor(mnY); y <= Math.ceil(mxY); y++) for (let x = Math.floor(mnX); x <= Math.ceil(mxX); x++) {
  const d = Math.hypot(x - cx, y - cy);
  if (d > R) continue;
  const c = px(x, y);
  const isGreen = Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2];
  if (isGreen) continue;
  const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
}
const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
console.log("\nlocal background pixels inside the ring (modal first):");
for (const [k, n] of top) { const c = k.split(",").map(Number); console.log(`   ${hex(c)} x${n}  lum ${lum(c).toFixed(4)}  contrast(brand) = ${contrast([0x7d,0x8a,0x50], c).toFixed(2)}:1`); }

const bg = top[0][0].split(",").map(Number);
console.log(`\n=== FOOTER (as shipped) ===`);
console.log(`  brand #7d8a50 vs modal local background ${hex(bg)} = ${contrast([0x7d,0x8a,0x50], bg).toFixed(2)}:1`);
// worst case within the ring
const worst = top.map(([k]) => k.split(",").map(Number)).reduce((a, b) => contrast([0x7d,0x8a,0x50], a) < contrast([0x7d,0x8a,0x50], b) ? a : b);
console.log(`  worst local background among top colors ${hex(worst)} = ${contrast([0x7d,0x8a,0x50], worst).toFixed(2)}:1`);
