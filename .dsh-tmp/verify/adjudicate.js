// FINAL, corrected adjudication across viewports (where the real layout differs) and frames.
// Methodology: effective backdrop = non-ink pixels ADJACENT to the artwork (within 3px),
// not the dominant colour of an arbitrary window. Reports design-intent vs rendered separately.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { evaluate } = require("./cdpws.js");
const { analyse } = require("./contrast3.js");
const { lum, ratio } = require("./inksweep.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;
const VIEWPORTS = [[754, 900], [1024, 900], [1440, 900], [1920, 1080]];

function shot(url, png, size, extra = []) {
  const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-fin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(ud, { recursive: true });
  try {
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
      "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
      { stdio: "ignore", timeout: 180000 });
  } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }
}

// locate marks directly in the image
function locate(png) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const BRAND = [125, 138, 80];
  const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  const rows = new Array(H).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = px(x, y);
    if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) rows[y]++;
  }
  const bands = []; let cur = null;
  for (let y = 0; y < H; y++) {
    if (rows[y] > 0) { if (!cur) cur = { a: y, b: y, n: 0 }; cur.b = y; cur.n += rows[y]; }
    else if (cur && y - cur.b > 25) { bands.push(cur); cur = null; }
  }
  if (cur) bands.push(cur);
  return bands.filter(b => b.b - b.a + 1 >= 20 && b.b - b.a + 1 <= 44).map(b => {
    const cy = (b.a + b.b) / 2;
    let x0 = 1e9, x1 = -1;
    for (let y = b.a; y <= b.b; y++) for (let x = 0; x < W; x++) {
      const c = px(x, y);
      if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
    }
    return { cy, cx: (x0 + x1) / 2, y0: b.a, y1: b.b, w: x1 - x0 + 1 };
  });
}

(async () => {
  const R = { perViewport: [] };
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("no server");
    console.log("server:", s.url);

    for (const [vw, vh] of VIEWPORTS) {
      const png = path.join(OUT, `fin-${vw}x${vh}.png`);
      shot(s.url, png, [vw, vh]);
      const found = locate(png);
      console.log(`\n### viewport ${vw}x${vh}: found ${found.length} mark band(s)`);
      const rec = { viewport: [vw, vh], png, marks: [] };
      for (const m of found) {
        const a = analyse(png, m.cx, m.cy, 20, `mark@${Math.round(m.cx)},${Math.round(m.cy)}`);
        const kind = m.cy < vh * 0.5 ? "navbar" : "footer";
        rec.marks.push({ kind, ...a });
        console.log(`  ${kind} @(${Math.round(m.cx)},${Math.round(m.cy)}) size ${m.w}x${m.y1 - m.y0 + 1}`);
        console.log(`    design-intent=${a.designIntent}:1 | effective bg=${a.effectiveBackdrop} (lum ${a.effectiveBackdropLum?.toFixed(4)})`);
        console.log(`    RENDERED all-ink =${a.renderedVsEffective_ALL}:1   core-ink=${a.renderedVsEffective_CORE}:1  (core ${a.corePct}%)`);
        console.log(`    per-pixel local contrast: min=${a.perPixelRatio_min?.toFixed(2)} p5=${a.perPixelRatio_p5?.toFixed(2)} med=${a.perPixelRatio_med?.toFixed(2)} p95=${a.perPixelRatio_p95?.toFixed(2)}`);
      }
      R.perViewport.push(rec);
    }

    // multi-frame at the widest viewport to test backdrop variance
    console.log("\n### multi-frame stability at 1440x900");
    const frames = [];
    for (let i = 0; i < 6; i++) {
      const png = path.join(OUT, `stb-${i}.png`);
      shot(s.url, png, [1440, 900]);
      const found = locate(png);
      const nav = found.find(m => m.cy < 450);
      if (nav) {
        const a = analyse(png, nav.cx, nav.cy, 20, "nav");
        frames.push({ i, all: a.renderedVsEffective_ALL, core: a.renderedVsEffective_CORE, bgMode: a.topNonInk[0]?.hex });
      }
    }
    R.frames = frames;
    const uniq = [...new Set(frames.map(f => f.all))];
    console.log("  navbar rendered(all) across frames:", JSON.stringify(uniq));

    console.log("\n================ FINAL VERDICT ================");
    const allNav = R.perViewport.flatMap(v => v.marks.filter(m => m.kind === "navbar").map(m => ({ vp: v.viewport[0], r: m.renderedVsEffective_ALL, c: m.renderedVsEffective_CORE })));
    const allFoot = R.perViewport.flatMap(v => v.marks.filter(m => m.kind === "footer").map(m => ({ vp: v.viewport[0], r: m.renderedVsEffective_ALL, c: m.renderedVsEffective_CORE })));
    console.log("NAVBAR rendered(all-ink) by viewport:", JSON.stringify(allNav.map(x => `${x.vp}px:${x.r}`)));
    console.log("NAVBAR rendered(core-ink) by viewport:", JSON.stringify(allNav.map(x => `${x.vp}px:${x.c}`)));
    console.log("FOOTER rendered(all-ink) by viewport:", JSON.stringify(allFoot.map(x => `${x.vp}px:${x.r}`)));
    console.log("FOOTER rendered(core-ink) by viewport:", JSON.stringify(allFoot.map(x => `${x.vp}px:${x.c}`)));
    const worstNav = Math.min(...allNav.map(x => x.r).filter(Number.isFinite));
    const worstFoot = Math.min(...allFoot.map(x => x.r).filter(Number.isFinite));
    console.log(`\nWORST navbar rendered(all) = ${worstNav.toFixed(3)}:1 -> ${worstNav >= 3 ? "PASS" : "FAIL"}`);
    console.log(`WORST footer rendered(all) = ${worstFoot.toFixed(3)}:1 -> ${worstFoot >= 3 ? "PASS" : "FAIL"}`);
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "final-adjudication.json"), JSON.stringify(R, null, 2));
  console.log("\nWROTE final-adjudication.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
