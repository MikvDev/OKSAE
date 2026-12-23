// Final legibility check: sample the ACTUAL background behind each rendered mark.
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const path = require("path");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return +((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2); };

for (const f of ["final_mark0_nav.png", "final_mark1_footer.png"]) {
  const im = loadPNG(path.join(OUT, f));
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
  const cnt = new Map();
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) { const k = px(x, y).join(","); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const sorted = [...cnt.entries()].sort((a, b) => b[1] - a[1]);
  // background = most common color that is NOT brand green
  const bg = sorted.find(([k]) => { const c = k.split(",").map(Number); return !(Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40); });
  const bgc = bg[0].split(",").map(Number);
  // ink = most common brand color
  const ink = sorted.find(([k]) => { const c = k.split(",").map(Number); return Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40; });
  const inkc = ink ? ink[0].split(",").map(Number) : null;
  console.log(`\n${f}`);
  console.log(`  rendered background : ${hex(bgc)} (x${bg[1]})`);
  console.log(`  rendered mark ink   : ${inkc ? hex(inkc) + " (x" + ink[1] + ")" : "n/a"}`);
  if (inkc) console.log(`  MEASURED contrast   : ${contrast(inkc, bgc)}:1   (WCAG 1.4.11 min 3:1 -> ${contrast(inkc, bgc) >= 3 ? "PASS" : "FAIL"})`);
}
