// Prove the intrinsic-size hardening: render BrandMark's exact DOM shape with the
// h-7/w-7 class INTENTIONALLY ABSENT (simulating unstyled / stylesheet-not-loaded),
// and measure the resulting SVG box. Before the fix: 300x300. After: 28x28.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const t = Date.now();

// Two variants of the SVG opening tag:
//   OLD (pre-fix): no width/height when showName=false
//   NEW (post-fix): width="28" height="28"
const OLD_ATTRS = `viewBox="140.5 140.5 1651 1651" aria-hidden="true" style="width:100%;height:100%;display:block"`;
const NEW_ATTRS = `width="28" height="28" viewBox="140.5 140.5 1651 1651" aria-hidden="true" style="width:100%;height:100%;display:block"`;

const svgInner = `<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/><path d="M966 1732L899 1730L831 1720L788 1712Z" fill="#7d8a50" fill-rule="evenodd"/>`;

// NOTE: no .h-7/.w-7 CSS defined anywhere -> exactly the unstyled failure state.
const page = (attrs) => `<!doctype html><html><head><style>
  body{margin:0;background:#f1eee5}
  .host{display:inline-flex;align-items:center;gap:2.24px}
</style></head><body>
<div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage host">
  <svg ${attrs}>${svgInner}</svg>
</div>
</body></html>`;

function render(html, name) {
  const hp = path.join(OUT, name + ".html");
  const pp = path.join(OUT, name + ".png");
  fs.writeFileSync(hp, html);
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
    "--user-data-dir=" + path.join(OUT, "edgeprofileHard"),
    `--screenshot=${pp}`, "--window-size=900,400", "--hide-scrollbars",
    "--virtual-time-budget=3000", "file:///" + hp.replace(/\\/g, "/")], { stdio: "ignore" });
  return pp;
}

const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
for (const [label, attrs] of [["OLD (pre-fix, no w/h attrs)", OLD_ATTRS], ["NEW (post-fix, w/h=28)", NEW_ATTRS]]) {
  const p = render(page(attrs), "hard_" + (label.startsWith("OLD") ? "old" : "new"));
  const im = loadPNG(p);
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
  let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1, n = 0;
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
    const c = px(x, y);
    if (Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2]) {
      n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y;
    }
  }
  console.log(`\n${label}  (canvas ${im.W}x${im.H})`);
  console.log(`  mark ink px=${n}`);
  if (n) console.log(`  ink bbox ${mnX},${mnY}..${mxX},${mxY} => ${mxX - mnX + 1}x${mxY - mnY + 1} px rendered`);
  else console.log("  NO INK FOUND");
}
