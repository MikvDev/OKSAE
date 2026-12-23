// Dump the footer's top-left region as a coarse ASCII map to SEE what is rendered.
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const im = loadPNG("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/live_9000.png");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

// Find the true top of the footer: first row where the dominant color is ~#222722
let footTop = -1;
for (let y = 7600; y < im.H; y++) {
  let n = 0;
  for (let x = 0; x < im.W; x += 8) { const c = px(x, y); if (Math.abs(c[0] - 0x22) < 6 && Math.abs(c[1] - 0x27) < 6 && Math.abs(c[2] - 0x22) < 6) n++; }
  if (n > (im.W / 8) * 0.9) { footTop = y; break; }
}
console.log("footer top row ~", footTop);

// ASCII map of region x 60..360, y footTop..footTop+220
const X0 = 60, X1 = 360, Y0 = footTop, Y1 = footTop + 220;
console.log(`\nASCII map x ${X0}..${X1}, y ${Y0}..${Y1}  (2x2 blocks; '.'=bg, '#'=white/ivory text, 'G'=green ink, '+'=other)`);
for (let y = Y0; y < Y1; y += 4) {
  let line = "";
  for (let x = X0; x < X1; x += 4) {
    const c = px(x, y);
    const isGreen = c[1] > c[0] + 3 && c[1] > c[2] + 8 && c[1] > 60;
    const isIvory = c[0] > 180 && c[1] > 180 && c[2] > 170;
    const isBg = Math.abs(c[0] - 0x22) < 12 && Math.abs(c[1] - 0x27) < 12 && Math.abs(c[2] - 0x22) < 12;
    line += isGreen ? "G" : isIvory ? "#" : isBg ? "." : "+";
  }
  console.log(String(y).padStart(5) + " " + line);
}

console.log("\n=== distinct non-background colors in that region ===");
const cnt = new Map();
for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const k = px(x, y).join(","); cnt.set(k, (cnt.get(k) || 0) + 1); }
for (const [k, n] of [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`   ${hex(k.split(",").map(Number))} x${n}`);
