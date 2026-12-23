// Zoom into the FOOTER region (y > 7800) and find the mark there.
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const im = loadPNG("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/live_9000.png");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

const Y0 = 8380, Y1 = 8700; // footer content band
console.log(`scanning footer band y ${Y0}..${Y1}`);
const cnt = new Map();
for (let y = Y0; y < Y1; y++) for (let x = 40; x < 760; x++) {
  const c = px(x, y); const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
}
const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
console.log("dominant colors in footer band (x 40..760):");
for (const [k, n] of top) console.log(`   ${hex(k.split(",").map(Number))}  x${n}`);

// Greenish ink: g highest, warm separation
function greenish(c) { const [r, g, b] = c; return g > r + 4 && g > b + 12 && g > 70 && g < 200; }
let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1, n = 0;
const inks = new Map();
for (let y = Y0; y < Y1; y++) for (let x = 0; x < 780; x++) {
  const c = px(x, y);
  if (greenish(c)) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y; const k = c.join(","); inks.set(k, (inks.get(k) || 0) + 1); }
}
console.log(`\ngreenish ink px in footer band: ${n}`);
if (n) {
  console.log(`  bbox: ${mnX},${mnY} .. ${mxX},${mxY}  => ${mxX - mnX + 1}x${mxY - mnY + 1} px`);
  console.log("  top ink colors:");
  for (const [k, c] of [...inks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`     ${hex(k.split(",").map(Number))}  x${c}`);
}

// Also: exact-match scan restricted to footer for #7d8a50
const isExact = c => c[0] === 0x7d && c[1] === 0x8a && c[2] === 0x50;
let e = 0, emnX = 1e9, emxX = -1, emnY = 1e9, emxY = -1;
for (let y = 7800; y < im.H; y++) for (let x = 0; x < im.W; x++) if (isExact(px(x, y))) { e++; if (x < emnX) emnX = x; if (x > emxX) emxX = x; if (y < emnY) emnY = y; if (y > emxY) emxY = y; }
console.log(`\nexact #7d8a50 px in footer region: ${e}` + (e ? ` bbox ${emnX},${emnY}..${emxX},${emxY} (${emxX - emnX + 1}x${emxY - emnY + 1})` : ""));
