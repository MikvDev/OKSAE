// Reliable version: no assumptions about x position. For each case row, scan the ENTIRE row,
// find brand-green ink anywhere, and report its bbox. Also report the ivory "case marker" to
// confirm each row actually rendered (so a 0 means "mark missing", not "row missing").
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const PROBE = path.join(OUT, "probe2");
const ROWH = 80;

const RING = `<svg viewBox="140.5 140.5 1651 1651" aria-hidden="true" style="width:100%;height:100%;display:block"><circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/><circle cx="966" cy="966" r="200" fill="#7d8a50"/></svg>`;
const mark = (extra = "") => `<div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage${extra}" style="display:inline-flex;align-items:center;gap:2.24px">${RING}</div>`;
const markExplicit = () => `<div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage" style="display:inline-flex;align-items:center;gap:2.24px"><svg viewBox="140.5 140.5 1651 1651" width="28" height="28" aria-hidden="true" style="display:block"><circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/><circle cx="966" cy="966" r="200" fill="#7d8a50"/></svg></div>`;

function shot(url, png, size) {
  const ud = path.join(os.tmpdir(), `edgep2-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
    "--virtual-time-budget=4000", `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url], { stdio: "ignore", timeout: 120000 });
}

(async () => {
  fs.mkdirSync(PROBE, { recursive: true });
  const css = fs.readFileSync(path.join(OUT, "wrapper-probe", "wrap.html"), "utf8").match(/<style>([\s\S]*?)<\/style>/)[1];
  const cases = [
    ["A navbar <a flex items-center>", `<a class="flex items-center gap-3">${mark()}<span>OKSAE</span></a>`],
    ["B div flex items-center", `<div class="flex items-center gap-3">${mark()}<span>OKSAE</span></div>`],
    ["C ACTUAL footer flex flex-col", `<div class="flex flex-col gap-4"><div class="flex items-center gap-3">${mark()}<span>OKSAE</span></div></div>`],
    ["D flex-col + shrink-0", `<div class="flex flex-col gap-4"><div class="flex items-center gap-3">${mark(" shrink-0")}<span>OKSAE</span></div></div>`],
    ["E flex-col + explicit svg 28x28", `<div class="flex flex-col gap-4"><div class="flex items-center gap-3">${markExplicit()}<span>OKSAE</span></div></div>`],
    ["F bare: div h-7 w-7 (no flex parent)", `${mark()}`],
    ["G bare in block div", `<div>${mark()}</div>`],
  ];
  const body = cases.map(([label, h], i) =>
    `<div class="row" style="height:${ROWH}px"><span class="tag">${i}</span>${h}</div>`).join("\n");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style>
<style>
body{margin:0;background:#222722;color:#a4aa91;font:14px sans-serif}
.row{display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid #3a3f3a;box-sizing:border-box}
.tag{color:#ff0;font:10px monospace;width:14px}
</style></head><body>${body}</body></html>`;
  const hp = path.join(PROBE, "p.html"); fs.writeFileSync(hp, html);
  const png = path.join(PROBE, "p.png");
  shot("file:///" + hp.replace(/\\/g, "/"), png, [800, cases.length * ROWH + 8]);
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  function near(o, t, tol) { return Math.abs(out[o] - t[0]) <= tol && Math.abs(out[o + 1] - t[1]) <= tol && Math.abs(out[o + 2] - t[2]) <= tol; }
  console.log(`image ${W}x${H}, rows=${cases.length} of ${ROWH}px\n`);
  console.log("=== brand-green ink scanned over the WHOLE row ===");
  for (let i = 0; i < cases.length; i++) {
    const y0 = i * ROWH, y1 = Math.min(H, (i + 1) * ROWH);
    let g = 0, x0 = 1e9, x1 = -1, yy0 = 1e9, yy1 = -1, anyInk = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
      const o = y * stride + x * bpp;
      if (!near(o, [34, 39, 34], 26)) anyInk++;
      if (near(o, [125, 138, 80], 50)) { g++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < yy0) yy0 = y; if (y > yy1) yy1 = y; }
    }
    const label = cases[i][0].padEnd(36);
    const markInfo = g ? `MARK (${x1 - x0 + 1}x${yy1 - yy0 + 1}) at x${x0}..${x1} y${yy0 - y0}..${yy1 - y0}` : "*** MARK NOT RENDERED ***";
    console.log(`row ${i} ${label}: green=${String(g).padStart(5)}  allInk=${String(anyInk).padStart(6)}  ${markInfo}`);
  }
  console.log("\nPNG:", png);
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
