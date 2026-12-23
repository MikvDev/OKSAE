// Find the real footer top (the ivory divider + #222722 block) and map its top-left corner.
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const im = loadPNG("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/live_9000.png");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

// The footer bottom band is pure #222722 (seen at y 8856..8999). Walk UP from the bottom
// to find where a *content* row (non-uniform) appears -> that is inside the footer body.
function rowUniform(y) {
  const first = px(0, y);
  for (let x = 4; x < im.W; x += 4) {
    const c = px(x, y);
    if (Math.abs(c[0] - first[0]) > 6 || Math.abs(c[1] - first[1]) > 6 || Math.abs(c[2] - first[2]) > 6) return false;
  }
  return true;
}
let lastContent = -1;
for (let y = im.H - 1; y > 7000; y--) { if (!rowUniform(y)) { lastContent = y; break; } }
console.log("last non-uniform row:", lastContent);

// Show row uniformity in the 8400..8900 range to find the footer content block
console.log("\nrow uniformity near bottom:");
for (let y = 8400; y < 8900; y += 20) console.log(`  y=${y} uniform=${rowUniform(y)} c0=${hex(px(0, y))} c720=${hex(px(720, y))}`);

// The footer content (logo + name) is in the region that is #212621-ish and non-uniform.
// Map a wide strip of the footer to find any non-neutral ink.
console.log("\n=== scanning footer body for non-neutral ink (x 0..900) ===");
for (let y = 8300; y < 8900; y += 2) {
  const found = [];
  for (let x = 0; x < 900; x++) {
    const c = px(x, y);
    const neutral = Math.abs(c[0] - c[1]) < 10 && Math.abs(c[1] - c[2]) < 10;
    if (!neutral) found.push([x, c]);
  }
  if (found.length > 3) {
    console.log(`  y=${y}: ${found.length} non-neutral px, e.g. x=${found[0][0]} ${hex(found[0][1])} ... x=${found[found.length - 1][0]} ${hex(found[found.length - 1][1])}`);
  }
}
