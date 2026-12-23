// Capture the LIVE page scrolled to the footer using CDP-free trick: a tall window plus
// an anchored fragment. Next renders the whole doc; we just need the footer viewport.
// Simplest reliable: render the live URL in a window whose height equals the doc height
// (we measured ~11900 for 12000 window). Then the footer IS in frame -- and indeed the
// footer text is there while the mark is not.
//
// So compare directly: does the LIVE footer mark render when we give the page a real
// layout pass and full animation time? Use a much longer virtual time budget AND
// confirm the mask animation completes in the live page context.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// Very long budget so every animation has certainly finished.
const png = path.join(OUT, "live_final.png");
execFileSync(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileZ"),
  `--screenshot=${png}`, "--window-size=1440,12000", "--hide-scrollbars",
  "--virtual-time-budget=30000", "http://127.0.0.1:3411/"], { stdio: "ignore" });

const im = loadPNG(png);
const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
console.log("render:", im.W + "x" + im.H);

// Find the footer brand row: ivory uppercase "OKSAE" text. Search lower half for rows
// with many bright pixels in x 100..400.
console.log("\nscanning for footer brand row (bright text in x 100..400):");
for (let y = 8000; y < im.H; y += 1) {
  let bright = 0, brightX0 = 1e9;
  for (let x = 100; x < 400; x++) { const c = px(x, y); if (c[0] > 170 && c[1] > 170 && c[2] > 160) { bright++; if (x < brightX0) brightX0 = x; } }
  if (bright > 8 && y % 1 === 0) { if (y % 15 === 0) console.log(`  y=${y} bright=${bright} firstX=${brightX0}`); }
}

// Precisely: locate the topmost bright row after 8600 (the OKSAE wordmark) and look left of it.
let wordTop = -1;
for (let y = 8600; y < im.H; y++) {
  let bright = 0;
  for (let x = 100; x < 400; x++) { const c = px(x, y); if (c[0] > 170 && c[1] > 170 && c[2] > 160) bright++; }
  if (bright > 6) { wordTop = y; break; }
}
console.log("\nfooter wordmark top row:", wordTop);

// Map the region to the LEFT of the wordmark (where the mark belongs).
if (wordTop > 0) {
  const Y0 = wordTop - 14, Y1 = wordTop + 40;
  console.log(`\nASCII map x 60..220, y ${Y0}..${Y1}  (mark should be a 28x28 ring here)`);
  for (let y = Y0; y < Y1; y += 1) {
    let line = "";
    for (let x = 60; x < 220; x += 1) {
      const c = px(x, y);
      const green = c[1] >= c[0] && c[1] > c[2] + 12 && c[1] > 70 && c[1] < 210;
      const ivory = c[0] > 170 && c[1] > 170 && c[2] > 160;
      const bg = c[0] < 60 && c[1] < 60 && c[2] < 60;
      line += green ? "G" : ivory ? "#" : bg ? "." : "+";
    }
    console.log(String(y).padStart(5) + " " + line);
  }
}
