// Full check 2 + 3 measurement on a REAL served page (production build on :3111).
// Starts the server, gets authoritative mark geometry via CDP, screenshots, measures
// per-mark local contrast from real rendered pixels (median + worst-case percentile),
// then ALWAYS kills the server and verifies cleanup.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { geometry, localContrast } = require("./contrast2.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;

function shot(url, png, size, extra = []) {
  const ud = path.join(os.tmpdir(), `edgefc-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
    "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
    { stdio: "ignore", timeout: 180000 });
}

// ink coverage of a mark region, given its on-page box, from a real screenshot
function regionInk(png, g) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const x0 = Math.max(0, Math.round(g.x)), y0 = Math.max(0, Math.round(g.y));
  const x1 = Math.min(W, Math.round(g.x + g.w)), y1 = Math.min(H, Math.round(g.y + g.h));
  const hist = new Map();
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const o = y * stride + x * bpp;
    const k = [out[o], out[o + 1], out[o + 2]].map(v => Math.round(v / 8) * 8).join(",");
    hist.set(k, (hist.get(k) || 0) + 1);
  }
  if (!hist.size) return { empty: true };
  const bg = [...hist.entries()].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
  let ink = 0, tot = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    tot++;
    const o = y * stride + x * bpp;
    if (Math.abs(out[o] - bg[0]) + Math.abs(out[o + 1] - bg[1]) + Math.abs(out[o + 2] - bg[2]) > 24) ink++;
  }
  return { bg, ink, tot, pct: (100 * ink) / Math.max(1, tot), empty: false };
}

(async () => {
  const R = { url: null, checks: {} };
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("server did not come up; see " + s.logFile);
    R.url = s.url;
    console.log("production server up on", s.url);

    const r = await get(s.url);
    const counts = (re) => (r.body.match(re) || []).length;
    const geom = {
      r792: counts(/r="792"/g), tree: counts(/M966 1732/g), evenodd: counts(/fill-rule="evenodd"/gi),
      brand: counts(/#7d8a50/gi), roleImg: counts(/role="img"/g), ariaOksae: counts(/aria-label="OKSAE"/g),
      dasharray: counts(/stroke-dasharray/gi), reduced: counts(/prefers-reduced-motion/gi),
      googleapis: counts(/fonts\.googleapis\.com/gi), tightViewBox: counts(/viewBox="140\.5 140\.5 1651 1651"/g),
      oksae: counts(/OKSAE/g), svg: counts(/<svg\b/g),
    };
    R.checks[2] = { http: r.status, bytes: r.body.length, counts, geom };
    console.log("\nCHECK 2 (production HTML):", JSON.stringify(geom));
    R.checks[2].pass = r.status === 200 && geom.r792 >= 2 && geom.tree >= 2 && geom.oksae >= 1 && geom.googleapis === 0;
    fs.writeFileSync(path.join(OUT, "prod-home.html"), r.body);

    // authoritative geometry via CDP against the production server
    const geo = await geometry(s.url, 9371);
    console.log("\nCDP geometry:", JSON.stringify(geo, null, 2));
    R.geometry = geo;

    // screenshots
    const pngDefault = shot(s.url, path.join(OUT, "final-default.png"), [1440, 2600]);
    const pngReduced = shot(s.url, path.join(OUT, "final-reduced.png"), [1440, 2600], ["--force-prefers-reduced-motion"]);
    R.screenshots = { default: pngDefault, reduced: pngReduced };

    // per-mark ink coverage + local contrast
    R.checks[3] = { marks: [] };
    console.log("\nCHECK 2/3 per-mark (from real pixels):");
    for (const g of geo) {
      const ink = regionInk(pngDefault, g);
      const inkRed = regionInk(pngReduced, g);
      const c = localContrast(pngDefault, g);
      const rec = {
        where: g.inFooter ? "footer" : "navbar", box: { x: g.x, y: g.y, w: g.w, h: g.h },
        stroke: g.stroke, pathFill: g.pathFill, display: g.display, maskId: g.maskId,
        inkDefault: ink, inkReduced: inkRed, contrast: c,
      };
      R.checks[3].marks.push(rec);
      console.log(`  ${rec.where}: box ${g.w}x${g.h} @(${g.x},${g.y}) stroke=${g.stroke}`);
      console.log(`    ink default=${ink.ink}/${ink.tot} (${ink.pct?.toFixed(1)}%)  reduced=${inkRed.ink}/${inkRed.tot} (${inkRed.pct?.toFixed(1)}%)`);
      console.log(`    backdrop lum p5=${c.bgP5?.toFixed(4)} med=${c.bgMed?.toFixed(4)} p95=${c.bgP95?.toFixed(4)} | markPx=${c.markPx} markLum=${c.markLum?.toFixed(4)}`);
      console.log(`    contrast median=${c.ratioMedian?.toFixed(3)}:1 worst(p5)=${c.ratioWorstP5?.toFixed(3)}:1 worst(p95)=${c.ratioWorstP95?.toFixed(3)}:1`);
    }
    R.checks[4] = {
      reducedRuleCount: geom.reduced, dasharrayCount: geom.dasharray,
      marksVisibleReduced: R.checks[3].marks.every(m => m.inkRedded ? true : (m.inkReduced.ink > 0)),
    };
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    const free = !portInUse(PORT);
    const user = await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable");
    R.cleanup = { port3111Free: free, leftoverPids: pidsOnPort(PORT), user3000Http: user };
    console.log(`\nCLEANUP: 3111 free=${free} leftovers=${JSON.stringify(pidsOnPort(PORT))} | user :3000 -> ${user}`);
  }
  fs.writeFileSync(path.join(OUT, "final-checks.json"), JSON.stringify(R, null, 2));
  console.log("\nWROTE final-checks.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
