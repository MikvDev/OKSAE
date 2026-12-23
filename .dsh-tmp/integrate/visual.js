// Render the mark at real sizes and measure: does it fill its box? what color?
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

// Backgrounds + the exact colors under test
const IVORY = [0xf1, 0xee, 0xe5];
const GRAPHITE = [0x22, 0x27, 0x22];

function analyze(png, bg) {
  const img = loadPNG(png);
  const { W, H, bpp, stride, out } = img;
  // bounding box of pixels that differ from the background
  let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
  const colors = new Map();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = y * stride + x * bpp;
      const r = out[o], g = out[o + 1], b = out[o + 2];
      const d = Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]);
      if (d > 30) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        const k = `${r},${g},${b}`;
        colors.set(k, (colors.get(k) || 0) + 1);
      }
    }
  }
  const top = [...colors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return {
    W, H,
    bbox: maxX < 0 ? null : { minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 },
    coverage: maxX < 0 ? 0 : +(((maxX - minX + 1) / W) * 100).toFixed(1),
    top,
  };
}

function hex(rgb) { return "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join(""); }

// WCAG relative luminance + contrast
function lum([r, g, b]) {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const la = lum(a), lb = lum(b);
  return +(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05))).toFixed(2);
}
const BRAND = [0x7d, 0x8a, 0x50];
const SAGE = [0xa4, 0xaa, 0x91];

console.log("=== WCAG contrast (SC 1.4.11 non-text minimum 3:1) ===");
console.log("  brand #7d8a50  on ivory", hex(IVORY), "   =", contrast(BRAND, IVORY) + ":1");
console.log("  brand #7d8a50  on graphite", hex(GRAPHITE), "=", contrast(BRAND, GRAPHITE) + ":1");
console.log("  sage  #a4aa91  on ivory", hex(IVORY), "   =", contrast(SAGE, IVORY) + ":1");
console.log("  sage  #a4aa91  on graphite", hex(GRAPHITE), "=", contrast(SAGE, GRAPHITE) + ":1");

// ---- Render the mark alone at 28px (the real h-7 w-7 size) on both backgrounds
const SVG_MARK = fs.readFileSync("C:/Users/ResTIC55/Documents/OKSAE/public/logo.svg", "utf8");

function harness(bgHex, boxPx, size) {
  return `<!doctype html><html><body style="margin:0;background:${bgHex};padding:20px">
  <svg width="${size}" height="${size}" viewBox="140.5 140.5 1651 1651" xmlns="http://www.w3.org/2000/svg">
    <circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>
    <path d="${SVG_MARK.match(/<path d="([^"]+)"/)[1]}" fill="#7d8a50" fill-rule="evenodd"/>
  </svg>
  </body></html>`;
}

for (const [nm, bg] of [["ivory", "#f1eee5"], ["graphite", "#222722"]]) {
  const p = render(harness(bg, 28, 28), "mark28_" + nm, 68, 68);
  const a = analyze(p, nm === "ivory" ? IVORY : GRAPHITE);
  console.log(`\n=== mark rendered at 28px on ${nm} (${bg}) -> ${path.basename(p)} ===`);
  console.log("  canvas:", a.W + "x" + a.H, "| ink bbox:", JSON.stringify(a.bbox));
  console.log("  ink width / 28px box =", a.coverage + "% of full canvas");
  console.log("  dominant colors:", a.top.map(([k, n]) => hex(k.split(",").map(Number)) + " x" + n).join(", "));
}

// ---- Fill-the-box proof: 28px box, compare tight vs full 1932 viewBox
const TREE = SVG_MARK.match(/<path d="([^"]+)"/)[1];
function fillTest(vb, label) {
  const html = `<!doctype html><html><body style="margin:0;background:#ffffff;padding:0">
  <svg width="28" height="28" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="966" cy="966" r="792" fill="none" stroke="#000" stroke-width="67"/>
  </svg></body></html>`;
  const p = render(html, "fill_" + label, 28, 28);
  const a = analyze(p, [255, 255, 255]);
  console.log(`  viewBox "${vb}" -> ink ${a.bbox.w}x${a.bbox.h} px, fills ${a.coverage}% of the 28px box width`);
}
console.log("\n=== fill-the-box test (28px box, ring only) ===");
fillTest("140.5 140.5 1651 1651", "tight");
fillTest("0 0 1932 1932", "full");
