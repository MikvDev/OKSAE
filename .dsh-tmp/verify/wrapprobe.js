// Reproduce the exact footer vs navbar wrapper structures with the REAL Tailwind CSS from the
// running site, to determine whether the footer mark collapses to zero size.
// We fetch the site's CSS and inline it, then render both structures and measure the mark ink.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const http = require("http");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const PROBE = path.join(OUT, "wrapper-probe");

function get(u) {
  return new Promise((res, rej) => {
    http.get(u, r => { let d = ""; r.on("data", c => d += c); r.on("end", () => res({ status: r.statusCode, body: d })); }).on("error", rej);
  });
}
function shot(url, png, size) {
  const ud = path.join(os.tmpdir(), `edgewp-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    "--hide-scrollbars", "--virtual-time-budget=4000", `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
    { stdio: ["ignore", "ignore", "ignore"], timeout: 120000 });
}

const GEOM = fs.readFileSync(path.join(OUT, "dom-3000.html"), "utf8");
// pull the real TREE path + FLOW from the served DOM so we render the exact same art
const treePath = (GEOM.match(/<path d="(M966 1732[\s\S]*?)"/) || [])[1] || "";

function markHtml(extra = "") {
  return `<div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage" style="display:inline-flex;align-items:center;gap:2.24px"${extra}>
<svg viewBox="140.5 140.5 1651 1651" aria-hidden="true" style="width:100%;height:100%;display:block">
<style>@media (prefers-reduced-motion: reduce){ .nomaskx { animation: none; stroke-dashoffset: 0; } }</style>
<mask id="mm" maskUnits="userSpaceOnUse" x="140.5" y="140.5" width="1651" height="1651">
<path d="M966 1720 L966 1000" pathLength="1" fill="none" stroke="white" stroke-width="150" class="nomaskx" style="stroke-dashoffset:0"/>
</mask>
<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>
<path d="${treePath.slice(0, 400)}" fill="#7d8a50" fill-rule="evenodd" mask="url(#mm)"/>
</svg></div>`;
}

(async () => {
  fs.mkdirSync(PROBE, { recursive: true });
  const cssRes = await get("http://127.0.0.1:3000/");
  const cssLinks = [...cssRes.body.matchAll(/href="(\/_next\/static\/[^"]+\.css)"/g)].map(m => m[1]);
  let css = "";
  for (const l of cssLinks) { const r = await get("http://127.0.0.1:3000" + l); css += r.body + "\n"; }
  console.log("collected", css.length, "bytes of site CSS from", cssLinks.length, "file(s)");

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style>
<style>body{margin:0}
.case{padding:16px;display:flex;align-items:center;gap:12px}
.ivory{background:#f1eee5;color:#a4aa91}
.graphite{background:#222722;color:#a4aa91}
.label{font:11px monospace;color:#000}
</style></head><body>
<div class="case ivory"><div class="label" style="width:150px">NAVBAR structure (inside &lt;a&gt;)</div>
<a href="#x" class="flex items-center gap-3 font-medium">${markHtml()}<span>OKSAE</span></a></div>

<div class="case graphite"><div class="label" style="width:150px;color:#fff">FOOTER structure (inside &lt;div flex&gt;)</div>
<div class="flex items-center gap-3">${markHtml()}<span>OKSAE</span></div></div>

<div class="case ivory"><div class="label" style="width:150px">FOOTER structure + flex-col parent</div>
<div class="flex flex-col gap-4"><div class="flex items-center gap-3">${markHtml()}<span>OKSAE</span></div></div></div>
</body></html>`;
  const hp = path.join(PROBE, "wrap.html");
  fs.writeFileSync(hp, html);
  const png = path.join(PROBE, "wrap.png");
  shot("file:///" + hp.replace(/\\/g, "/"), png, [900, 260]);
  const img = loadPNG(png);
  const { W, H, bpp, stride, out } = img;
  function near(o, t, tol) { return Math.abs(out[o] - t[0]) <= tol && Math.abs(out[o + 1] - t[1]) <= tol && Math.abs(out[o + 2] - t[2]) <= tol; }
  console.log("\n=== brand-green ink per horizontal band ===");
  const bands = [["navbar (in <a>)", 0, 90], ["footer (in div flex)", 90, 175], ["footer (flex-col)", 175, 260]];
  for (const [name, y0, y1] of bands) {
    let g = 0, x0 = 1e9, x1 = -1, yy0 = 1e9, yy1 = -1;
    for (let y = y0; y < Math.min(H, y1); y++) for (let x = 150; x < Math.min(W, 420); x++) {
      const o = y * stride + x * bpp;
      if (near(o, [125, 138, 80], 45)) { g++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < yy0) yy0 = y; if (y > yy1) yy1 = y; }
    }
    console.log(`${name.padEnd(24)}: green px=${String(g).padStart(5)} ${g ? `bbox ${x0},${yy0}..${x1},${yy1} (${x1 - x0 + 1}x${yy1 - yy0 + 1})` : "*** MARK NOT RENDERED ***"}`);
  }
  console.log("\nPNG:", png, fs.statSync(png).size, "bytes");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
