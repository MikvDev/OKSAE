// Root-cause: is the FOOTER mark zero-width? The footer is a cached Server Component
// ("use cache") inside Next 16 Cache Components. The <style> tag inside SVG relies on the
// class name from useId. On the server, useId produces ids; the footer's SSR'd `<style>`
// may be dropped or its class hashed differently from the markup.
//
// Test: render the footer mark's EXACT served markup + the page CSS, offline, at 28px,
// and see whether the tree+ring appear.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

const served = fs.readFileSync(path.join(OUT, "served.html"), "utf8");
// pull the FOOTER mark svg (2nd one)
const re = /<svg[^>]*viewBox="140\.5 140\.5 1651 1651"[\s\S]*?<\/svg>/g;
const all = [...served.matchAll(re)].map(m => m[0]);
console.log("marks in served html:", all.length);
const footerSvg = all[1];
const wrap = `<div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage" style="display:inline-flex;align-items:center;gap:2.24px">${footerSvg}</div>`;

const html = `<!doctype html><html><head><style>
  .h-7{height:1.75rem}.w-7{width:1.75rem}
  body{margin:0;background:#222722}
  .row{display:flex;align-items:center;gap:0.75rem;color:#f1eee5;padding:10px}
  .text-sage{color:#a4aa91}
</style></head><body>
<div class="row">${wrap}<span>OKSAE</span></div>
</body></html>`;

const hp = path.join(OUT, "footermark.html");
const png = path.join(OUT, "footermark.png");
fs.writeFileSync(hp, html);
execFileSync(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileF"),
  `--screenshot=${png}`, "--window-size=300,70", "--hide-scrollbars",
  "--virtual-time-budget=5000", "file:///" + hp.replace(/\\/g, "/")], { stdio: "ignore" });

const im = loadPNG(png);
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
console.log(`\nrender ${im.W}x${im.H}; ASCII 0..120 x 0..60`);
for (let y = 0; y < 60; y += 2) {
  let line = "";
  for (let x = 0; x < 120; x += 2) {
    const c = px(x, y);
    const green = c[1] >= c[0] && c[1] > c[2] + 12 && c[1] > 70;
    const ivory = c[0] > 170 && c[1] > 170;
    const bg = c[0] < 60 && c[1] < 60 && c[2] < 60;
    line += green ? "G" : ivory ? "#" : bg ? "." : "+";
  }
  console.log(String(y).padStart(3) + " " + line);
}
// count exact brand pixels in the left 40px (where the mark should be)
let n = 0;
for (let y = 0; y < im.H; y++) for (let x = 0; x < 40; x++) { const c = px(x, y); if (Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2]) n++; }
console.log("\nbrand ink px in the left 40px (mark area):", n);
