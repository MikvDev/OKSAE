// Direct evidence from the LIVE page: render it and locate BOTH marks by their exact
// expected positions, using the DOM dump to know the structure. Additionally force the
// animation to its end state and to its START state to see whether the MASK hides the tree.
// Read-only: only GETs and its own headless render of the public URL.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const LIVE = "http://127.0.0.1:3000/";

function shot(url, png, size, extra = []) {
  const ud = path.join(os.tmpdir(), `edgelive-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
    "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
    { stdio: "ignore", timeout: 150000 });
}

(async () => {
  const r = {};
  // 1. default render, tall
  const p1 = path.join(OUT, "live-default.png");
  shot(LIVE, p1, [1440, 2600]);
  // 2. reduced motion
  const p2 = path.join(OUT, "live-reduced.png");
  shot(LIVE, p2, [1440, 2600], ["--force-prefers-reduced-motion"]);
  // 3. tiny virtual time budget => animation barely started (tests whether the mask hides the tree)
  const p3 = path.join(OUT, "live-early.png");
  shot(LIVE, p3, [1440, 2600], ["--virtual-time-budget=1"]);

  for (const [name, p] of [["default", p1], ["reduced-motion", p2], ["earliest-frame", p3]]) {
    const img = loadPNG(p); const { W, H, bpp, stride, out } = img;
    const near = (o, t, tol) => Math.abs(out[o] - t[0]) <= tol && Math.abs(out[o + 1] - t[1]) <= tol && Math.abs(out[o + 2] - t[2]) <= tol;
    // brand green anywhere
    let tot = 0; const bands = [];
    const rowN = new Array(H).fill(0); const rowX0 = new Array(H).fill(1e9), rowX1 = new Array(H).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = y * stride + x * bpp;
      if (near(o, [125, 138, 80], 22)) { rowN[y]++; tot++; if (x < rowX0[y]) rowX0[y] = x; if (x > rowX1[y]) rowX1[y] = x; }
    }
    let cur = null;
    for (let y = 0; y < H; y++) {
      if (rowN[y] >= 3) { if (!cur) cur = { a: y, b: y, n: 0, x0: 1e9, x1: -1 }; cur.b = y; cur.n += rowN[y]; cur.x0 = Math.min(cur.x0, rowX0[y]); cur.x1 = Math.max(cur.x1, rowX1[y]); }
      else if (cur && y - cur.b > 40) { bands.push(cur); cur = null; }
    }
    if (cur) bands.push(cur);
    r[name] = { png: p, imgW: W, imgH: H, totalGreen: tot, bands: bands.map(b => ({ y: [b.a, b.b], h: b.b - b.a + 1, px: b.n, x: [b.x0, b.x1], w: b.x1 - b.x0 + 1 })) };
    console.log(`--- ${name} (${W}x${H}) ---`);
    console.log(`  total brand-green px = ${tot}`);
    for (const b of r[name].bands) console.log(`  band y${b.y[0]}..${b.y[1]} h=${b.h} px=${b.px} x${b.x[0]}..${b.x[1]} w=${b.w}`);
    if (!r[name].bands.length) console.log("  *** NO brand-green mark anywhere on the page ***");
  }
  fs.writeFileSync(path.join(OUT, "live-marks.json"), JSON.stringify(r, null, 2));
  console.log("\nWROTE live-marks.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
