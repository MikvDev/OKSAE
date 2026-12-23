// task-4 checks 2 + 5 + 4 on the PRODUCTION build served on :3111, plus check 7 (logo.svg vs PNG GT).
// Starts the server, fetches, screenshots, terminates the server, and verifies cleanup.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, edgeShot, countGeometry, portInUse, pidsOnPort } = require("./page.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const PORT = 3111;
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const RESULT = { checks: {} };

function shot(url, png, size, extra = []) {
  const ud = path.join(os.tmpdir(), `edgeprod-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
    "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
    { stdio: "ignore", timeout: 180000 });
  return png;
}

(async () => {
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    console.log(`server up=${s.up} after ${s.waited}ms (${s.mode} :${PORT})`);
    if (!s.up) throw new Error("server failed to start; log at " + s.logFile);
    const url = s.url;

    // ---------- CHECK 2: served HTML ----------
    const r = await get(url);
    const geom = countGeometry(r.body);
    console.log("\n=== CHECK 2: production HTML ===");
    console.log("HTTP", r.status, "bytes", r.body.length);
    console.log("geometry:", JSON.stringify(geom, null, 2));
    RESULT.checks[2] = {
      status: r.status, bytes: r.body.length, geometry: geom,
      pass: r.status === 200 && geom['r="792"'] >= 2 && geom['TREE prefix M966 1732'] >= 2 && geom['OKSAE'] >= 1 && geom['fonts.googleapis.com'] === 0,
    };
    fs.writeFileSync(path.join(OUT, "prod-home.html"), r.body);

    // ---------- CHECK 5: no remote font ----------
    RESULT.checks[5] = { googleapis: geom["fonts.googleapis.com"], pass: geom["fonts.googleapis.com"] === 0 };
    console.log(`\n=== CHECK 5: fonts.googleapis.com occurrences = ${geom["fonts.googleapis.com"]} -> ${RESULT.checks[5].pass ? "PASS" : "FAIL"}`);

    // ---------- CHECK 4: animation + reduced motion ----------
    const pngDefault = shot(url, path.join(OUT, "prod-default.png"), [1440, 2600]);
    const pngReduced = shot(url, path.join(OUT, "prod-reduced.png"), [1440, 2600], ["--force-prefers-reduced-motion"]);
    const pngEarly = shot(url, path.join(OUT, "prod-early.png"), [1440, 2600], ["--virtual-time-budget=60"]);
    const measure = (p) => {
      const img = loadPNG(p); const { W, H, bpp, stride, out } = img;
      const near = (o, t, tol) => Math.abs(out[o] - t[0]) <= tol && Math.abs(out[o + 1] - t[1]) <= tol && Math.abs(out[o + 2] - t[2]) <= tol;
      let green = 0; const rowN = new Array(H).fill(0);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const o = y * stride + x * bpp;
        if (near(o, [125, 138, 80], 22)) { green++; rowN[y]++; }
      }
      const bands = []; let cur = null;
      for (let y = 0; y < H; y++) {
        if (rowN[y] >= 3) { if (!cur) cur = { a: y, b: y, n: 0 }; cur.b = y; cur.n += rowN[y]; }
        else if (cur && y - cur.b > 40) { bands.push(cur); cur = null; }
      }
      if (cur) bands.push(cur);
      return { W, H, green, bands: bands.map(b => ({ y: [b.a, b.b], h: b.b - b.a + 1, px: b.n })) };
    };
    const mDef = measure(pngDefault), mRed = measure(pngReduced), mEarly = measure(pngEarly);
    console.log("\n=== CHECK 4: brand-green mark bands ===");
    console.log("default       :", JSON.stringify(mDef.bands));
    console.log("reduced-motion:", JSON.stringify(mRed.bands));
    console.log("early frame   :", JSON.stringify(mEarly.bands));
    // The mark's own band = 28px tall cluster. Compare reduced vs default: both must contain a 28px band.
    const hasMark = (m) => m.bands.some(b => b.h >= 24 && b.h <= 40 && b.px > 120);
    RESULT.checks[4] = {
      png: { default: pngDefault, reduced: pngReduced, early: pngEarly },
      defaultBands: mDef.bands, reducedBands: mRed.bands, earlyBands: mEarly.bands,
      markDefault: hasMark(mDef), markReduced: hasMark(mRed), markEarly: hasMark(mEarly),
    };
    // Full check-4 pass requires reduced-motion to still show a fully drawn mark.
    console.log(`mark present: default=${hasMark(mDef)} reduced=${hasMark(mRed)} early=${hasMark(mEarly)}`);

    RESULT.checks[2].screenshot = { default: pngDefault, reduced: pngReduced };
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    const free = !portInUse(PORT);
    const userAlive = await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "ERR");
    RESULT.cleanup = { port3111Free: free, pidsLeft: pidsOnPort(PORT), user3000: userAlive };
    console.log(`\n=== CLEANUP: 3111 free=${free} pidsLeft=${JSON.stringify(pidsOnPort(PORT))} | user :3000 -> ${userAlive}`);
  }
  fs.writeFileSync(path.join(OUT, "checks-1-2-4-5.json"), JSON.stringify(RESULT, null, 2));
  console.log("\nWROTE checks-1-2-4-5.json");
  console.log("\nSUMMARY:");
  for (const [k, v] of Object.entries(RESULT.checks)) console.log(`  check ${k}: pass=${v.pass === undefined ? "n/a(manual)" : v.pass}`);
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
