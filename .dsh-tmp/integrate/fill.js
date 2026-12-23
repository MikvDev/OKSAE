// Unambiguous fill measurement at a larger box size, plus the real page render.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

function render(html, name, w, h) {
  const htmlPath = path.join(OUT, name + ".html");
  const pngPath = path.join(OUT, name + ".png");
  fs.writeFileSync(htmlPath, html);
  execFileSync(EDGE, [
    "--headless=new", "--no-sandbox", "--disable-gpu",
    "--user-data-dir=" + path.join(OUT, "edgeprofile"),
    `--screenshot=${pngPath}`, `--window-size=${w},${h}`,
    "file:///" + htmlPath.replace(/\\/g, "/"),
  ], { stdio: "ignore" });
  return pngPath;
}

function inkBox(png, isInk) {
  const im = loadPNG(png);
  let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1, n = 0;
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
    const o = y * im.stride + x * im.bpp;
    if (isInk(im.out[o], im.out[o + 1], im.out[o + 2])) {
      n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y;
    }
  }
  return { n, mnX, mnY, mxX, mxY, w: mxX - mnX + 1, h: mxY - mnY + 1, W: im.W, H: im.H };
}

const greenish = (r, g, b) => g > r + 6 && g > b + 6;
const SZ = 200; // big enough that the ring stroke is many pixels wide

console.log("=== ring fill at " + SZ + "px box, page exactly " + SZ + "x" + SZ + " ===");
for (const [label, vb] of [["tight", "140.5 140.5 1651 1651"], ["full ", "0 0 1932 1932"]]) {
  const html = `<!doctype html><html><body style="margin:0;background:#ffffff">
<svg width="${SZ}" height="${SZ}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">
<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/></svg></body></html>`;
  const f = render(html, "big_" + label.trim(), SZ, SZ);
  const b = inkBox(f, greenish);
  console.log(`  ${label} viewBox="${vb}"`);
  console.log(`     ring ink bbox = ${b.mnX},${b.mnY} .. ${b.mxX},${b.mxY}  (${b.w}x${b.h} of ${b.W}x${b.H})`);
  console.log(`     fill vs box  = ${((b.w / SZ) * 100).toFixed(1)}% wide, ${((b.h / SZ) * 100).toFixed(1)}% tall; margins L=${b.mnX} T=${b.mnY} R=${SZ - 1 - b.mxX} B=${SZ - 1 - b.mxY}`);
}

// Full mark (ring + tree) fill, same comparison
const TREE = fs.readFileSync("C:/Users/ResTIC55/Documents/OKSAE/public/logo.svg", "utf8").match(/<path d="([^"]+)"/)[1];
console.log("\n=== full mark (ring+tree) fill at " + SZ + "px ===");
for (const [label, vb] of [["tight", "140.5 140.5 1651 1651"], ["full ", "0 0 1932 1932"]]) {
  const html = `<!doctype html><html><body style="margin:0;background:#ffffff">
<svg width="${SZ}" height="${SZ}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">
<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>
<path d="${TREE}" fill="#7d8a50" fill-rule="evenodd"/></svg></body></html>`;
  const f = render(html, "fullmark_" + label.trim(), SZ, SZ);
  const b = inkBox(f, greenish);
  console.log(`  ${label} -> ink bbox ${b.mnX},${b.mnY}..${b.mxX},${b.mxY} (${b.w}x${b.h}) fill ${((b.w / SZ) * 100).toFixed(1)}% of box`);
}
