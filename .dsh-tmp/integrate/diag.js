// Diagnose: what exactly is in the rendered PNGs, and why are dark/white pixels present?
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

// Minimal, unambiguous: white page, one black filled rect 28x28 at 0,0, no padding.
const probe = `<!doctype html><html><body style="margin:0;background:#ffffff">
<svg width="28" height="28" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
<rect x="0" y="0" width="28" height="28" fill="#000000"/></svg></body></html>`;
const p = render(probe, "probe", 28, 28);
const img = loadPNG(p);
console.log("probe canvas:", img.W + "x" + img.H, "ch:", img.ch, "bpp:", img.bpp, "stride:", img.stride);
let nonwhite = 0, minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
const seen = new Map();
for (let y = 0; y < img.H; y++) for (let x = 0; x < img.W; x++) {
  const o = y * img.stride + x * img.bpp;
  const [r, g, b] = [img.out[o], img.out[o + 1], img.out[o + 2]];
  const k = `${r},${g},${b}`; seen.set(k, (seen.get(k) || 0) + 1);
  if (r < 200 || g < 200 || b < 200) { nonwhite++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
}
console.log("non-white px:", nonwhite, "bbox:", minX, minY, maxX, maxY);
console.log("colors in probe:", [...seen.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>k+" x"+n).join(" | "));

// Now the ring-only test, page 28x28 exact, no padding, to measure true fill.
const TREE = fs.readFileSync("C:/Users/ResTIC55/Documents/OKSAE/public/logo.svg", "utf8").match(/<path d="([^"]+)"/)[1];
for (const [label, vb] of [["tight", "140.5 140.5 1651 1651"], ["full", "0 0 1932 1932"]]) {
  const html = `<!doctype html><html><body style="margin:0;background:#ffffff">
<svg width="28" height="28" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">
<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/></svg></body></html>`;
  const f = render(html, "ring_" + label, 28, 28);
  const im = loadPNG(f);
  let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1, cnt = 0;
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
    const o = y * im.stride + x * im.bpp;
    const r = im.out[o], g = im.out[o + 1], b = im.out[o + 2];
    // greenish ink: g noticeably above r and b
    if (g > r + 8 && g > b + 8) { cnt++; if (x<mnX)mnX=x; if(x>mxX)mxX=x; if(y<mnY)mnY=y; if(y>mxY)mxY=y; }
  }
  console.log(`ring[${label}] vb="${vb}" -> greenish px=${cnt} bbox=${mnX},${mnY}..${mxX},${mxY} (${mxX-mnX+1}x${mxY-mnY+1}) of ${im.W}x${im.H}`);
}
