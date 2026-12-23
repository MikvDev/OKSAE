// CRITICAL TEST: in the REAL served page, does the footer mark's tree render?
// Hypothesis: the <style> element inside SVG is injected in the SSR HTML; the CSS class is
// hashed per instance (useId) and works. But the footer is `use cache` (a cached Server
// Component). Let me check whether the rendered footer SVG contains the mask paths, and
// whether the footer mark is actually positioned where I think.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

// Crop the exact footer brand row: served HTML says the footer brand row is
// <div class="flex items-center gap-3"> with the h-7 w-7 mark then the brand name.
// In live_9000 that row should be the FIRST content row of the footer body.
// Earlier we found footer body content rows: y 8664..8836 (ivory text at 8664?).
// Let's dump an ASCII map of x 100..700, y 8640..8850 to SEE the footer brand row.
const im = loadPNG("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/live_9000.png");
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

console.log("ASCII map x 100..660 (step 4), y 8630..8860 (step 3)");
console.log("legend  G=brand-green-ish  #=ivory(light)  .=footer dark bg  +=other\n");
for (let y = 8630; y < 8860; y += 3) {
  let line = "";
  for (let x = 100; x < 660; x += 4) {
    const c = px(x, y);
    const green = c[1] >= c[0] && c[1] > c[2] + 12 && c[1] > 70 && c[1] < 200;
    const ivory = c[0] > 170 && c[1] > 170 && c[2] > 160;
    const bg = c[0] < 60 && c[1] < 60 && c[2] < 60;
    line += green ? "G" : ivory ? "#" : bg ? "." : "+";
  }
  console.log(String(y).padStart(5) + " " + line);
}
