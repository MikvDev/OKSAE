// Confirm the FOOTER mark: crop-render the region around it and analyse shape + color.
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const im = loadPNG("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/live_9000.png");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

const X0 = 140, X1 = 210, Y0 = 8740, Y1 = 8810;
console.log("ASCII map of suspected FOOTER mark, x " + X0 + ".." + X1 + ", y " + Y0 + ".." + Y1);
console.log("legend: G=greenish ink, .=footer bg(#212621-ish), +=other\n");
for (let y = Y0; y < Y1; y += 1) {
  let line = "";
  for (let x = X0; x < X1; x += 1) {
    const c = px(x, y);
    const isGreen = c[1] > c[0] + 3 && c[1] > c[2] + 10 && c[1] > 60;
    const isBg = Math.abs(c[0] - 0x21) < 10 && Math.abs(c[1] - 0x26) < 10 && Math.abs(c[2] - 0x21) < 10;
    line += isGreen ? "G" : isBg ? "." : "+";
  }
  console.log(String(y).padStart(5) + " " + line);
}

// bbox + dominant ink color of greenish pixels in that window
let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1, n = 0;
const cc = new Map();
for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
  const c = px(x, y);
  if (c[1] > c[0] + 3 && c[1] > c[2] + 10 && c[1] > 60) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y; const k = c.join(","); cc.set(k, (cc.get(k) || 0) + 1); }
}
console.log(`\ngreenish px: ${n}`);
if (n) {
  console.log(`bbox: ${mnX},${mnY}..${mxX},${mxY} => ${mxX - mnX + 1}x${mxY - mnY + 1}`);
  console.log("top colors:");
  for (const [k, v] of [...cc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`   ${hex(k.split(",").map(Number))} x${v}`);
}
