// Confirm the collapse mechanism: in a flex-col parent, does the div[role=img] with h-7 w-7
// and an inner svg{width:100%;height:100%} collapse? Measure computed widths via a CSS-reporting trick:
// render the SAME structures with a visible outline so we can measure the box, plus test fixes.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const PROBE = path.join(OUT, "collapse-probe");

const RING = `<svg viewBox="140.5 140.5 1651 1651" aria-hidden="true" style="width:100%;height:100%;display:block"><circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/><circle cx="966" cy="966" r="200" fill="#7d8a50"/></svg>`;
const mark = () => `<div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage" style="display:inline-flex;align-items:center;gap:2.24px">${RING}</div>`;

function shot(url, png, size) {
  const ud = path.join(os.tmpdir(), `edgecp-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
    "--virtual-time-budget=4000", `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url], { stdio: "ignore", timeout: 120000 });
}

(async () => {
  fs.mkdirSync(PROBE, { recursive: true });
  const css = fs.readFileSync(path.join(OUT, "wrapper-probe", "wrap.html"), "utf8").match(/<style>([\s\S]*?)<\/style>/)[1];
  const cases = [
    ["A navbar: <a class=flex items-center gap-3>", `<a class="flex items-center gap-3">${mark()}<span>OKSAE</span></a>`],
    ["B footer: <div class=flex items-center gap-3>", `<div class="flex items-center gap-3">${mark()}<span>OKSAE</span></div>`],
    ["C footer ACTUAL: <div class=flex flex-col gap-4>", `<div class="flex flex-col gap-4"><div class="flex items-center gap-3">${mark()}<span>OKSAE</span></div></div>`],
    ["D fix: add shrink-0 to mark wrapper", `<div class="flex flex-col gap-4"><div class="flex items-center gap-3"><div role="img" aria-label="OKSAE" class="h-7 w-7 shrink-0 text-sage" style="display:inline-flex;align-items:center;gap:2.24px">${RING}</div><span>OKSAE</span></div></div>`],
    ["E fix: give svg explicit width/height 28", `<div class="flex flex-col gap-4"><div class="flex items-center gap-3"><div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage" style="display:inline-flex;align-items:center;gap:2.24px"><svg viewBox="140.5 140.5 1651 1651" width="28" height="28" aria-hidden="true" style="display:block"><circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/><circle cx="966" cy="966" r="200" fill="#7d8a50"/></svg></div><span>OKSAE</span></div></div>`],
    ["F fix: w-7 h-7 + flex-none on mark", `<div class="flex flex-col gap-4"><div class="flex items-center gap-3"><div role="img" aria-label="OKSAE" class="h-7 w-7 flex-none text-sage" style="display:inline-flex;align-items:center;gap:2.24px">${RING}</div><span>OKSAE</span></div></div>`],
  ];
  const rows = cases.map(([label, body], i) =>
    `<div class="case" style="height:70px"><div class="lbl">${label}</div><div class="holder">${body}</div></div>`).join("\n");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style>
<style>body{margin:0;background:#222722;color:#a4aa91}
.case{display:flex;align-items:center;gap:10px;padding:6px 12px;border-bottom:1px solid #333}
.lbl{width:340px;font:11px monospace;color:#fff}
.holder{display:flex;align-items:center}
</style></head><body>${rows}</body></html>`;
  const hp = path.join(PROBE, "c.html"); fs.writeFileSync(hp, html);
  const png = path.join(PROBE, "c.png");
  shot("file:///" + hp.replace(/\\/g, "/"), png, [700, cases.length * 70 + 10]);
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  function near(o, t, tol) { return Math.abs(out[o] - t[0]) <= tol && Math.abs(out[o + 1] - t[1]) <= tol && Math.abs(out[o + 2] - t[2]) <= tol; }
  console.log("=== mark ink per case (brand green in x340..520) ===");
  for (let i = 0; i < cases.length; i++) {
    const y0 = i * 70 + 6, y1 = (i + 1) * 70;
    let g = 0, x0 = 1e9, x1 = -1, yy0 = 1e9, yy1 = -1;
    for (let y = y0; y < Math.min(H, y1); y++) for (let x = 340; x < Math.min(W, 560); x++) {
      const o = y * stride + x * bpp;
      if (near(o, [125, 138, 80], 50)) { g++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < yy0) yy0 = y; if (y > yy1) yy1 = y; }
    }
    console.log(`${cases[i][0].padEnd(48)}: ${String(g).padStart(5)} px ${g ? `(${x1 - x0 + 1}x${yy1 - yy0 + 1})` : "  *** NOT RENDERED ***"}`);
  }
  console.log("\nPNG:", png);
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
