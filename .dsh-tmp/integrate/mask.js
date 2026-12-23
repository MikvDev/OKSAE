// The footer mark's TREE is masked by an animation that starts at stroke-dashoffset:1.
// Confirm: the mask strokes start hidden, and the CSS animation only runs if the
// stylesheet's @keyframes are actually applied. Render the mark standalone with the
// exact production CSS to see the start and end states.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const TREE = fs.readFileSync("C:/Users/ResTIC55/Documents/OKSAE/public/logo.svg", "utf8").match(/<path d="([^"]+)"/)[1];
const FLOW = [
  ["M690 1745 C860 1575 966 1350 966 1160", 0, 0.3],
  ["M1242 1745 C1072 1575 966 1350 966 1160", 0, 0.3],
  ["M436 1560 C760 1455 940 1260 966 1000", 0, 0.4],
  ["M1496 1560 C1172 1455 992 1260 966 1000", 0, 0.4],
  ["M966 1010 C925 870 810 790 650 792 C520 792 400 852 285 938", 0.38, 0.42],
  ["M966 1010 C1007 870 1122 790 1282 792 C1412 792 1532 852 1647 938", 0.38, 0.42],
  ["M668 792 C540 715 440 620 350 520", 0.62, 0.3],
  ["M1264 792 C1392 715 1492 620 1582 520", 0.62, 0.3],
  ["M966 820 C900 590 760 475 500 440", 0.52, 0.42],
  ["M966 820 C1032 590 1172 475 1432 440", 0.52, 0.42],
  ["M895 615 C790 505 700 455 680 300", 0.7, 0.3],
  ["M1037 615 C1142 505 1232 455 1252 300", 0.7, 0.3],
  ["M966 1720 L966 1000", 0, 0.4],
  ["M966 1010 L966 270", 0.38, 0.57],
];
const D = 0.9;
const flowPaths = FLOW.map(([d, s, l]) =>
  `<path class="A" d="${d}" pathLength="1" fill="none" stroke="white" stroke-width="150" style="animation-delay:${s * D}s;animation-duration:${l * D}s"/>`).join("");

// Two variants: animating (as shipped) and forced-final (dashoffset 0, no animation)
function page(kind) {
  const css = kind === "anim"
    ? `.A { stroke-dasharray: 1 2; stroke-dashoffset: 1; animation: K linear forwards; }
       @keyframes K { to { stroke-dashoffset: 0; } }`
    : `.A { stroke-dasharray: 1 2; stroke-dashoffset: 0; }`;
  return `<!doctype html><html><body style="margin:0;background:#222722;padding:10px">
<svg width="200" height="200" viewBox="140.5 140.5 1651 1651" xmlns="http://www.w3.org/2000/svg">
<style>${css}</style>
<mask id="m" maskUnits="userSpaceOnUse" x="140.5" y="140.5" width="1651" height="1651">${flowPaths}</mask>
<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>
<path d="${TREE}" fill="#7d8a50" fill-rule="evenodd" mask="url(#m)"/>
</svg></body></html>`;
}

for (const kind of ["anim", "static"]) {
  for (const budget of [300, 6000]) {
    const htmlPath = path.join(OUT, `mask_${kind}_${budget}.html`);
    const png = path.join(OUT, `mask_${kind}_${budget}.png`);
    fs.writeFileSync(htmlPath, page(kind));
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
      "--user-data-dir=" + path.join(OUT, "edgeprofileM"),
      `--screenshot=${png}`, "--window-size=220,220", "--hide-scrollbars",
      `--virtual-time-budget=${budget}`, "file:///" + htmlPath.replace(/\\/g, "/")], { stdio: "ignore" });
    const im = loadPNG(png);
    const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
    let tree = 0, ring = 0;
    for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
      const c = px(x, y);
      const isInk = Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40 && Math.abs(c[2] - 0x50) < 40 && c[1] > c[2];
      if (!isInk) continue;
      // tree ink is interior; ring ink is near the outer circle
      const cx = x - 10, cy = y - 10, d = Math.hypot(cx - 100, cy - 100);
      if (Math.abs(d - 96) < 5) ring++; else if (d < 88) tree++;
    }
    console.log(`${kind.padEnd(7)} budget=${String(budget).padStart(4)}ms -> ring ink px=${ring}, TREE(fill) ink px=${tree}`);
  }
}
