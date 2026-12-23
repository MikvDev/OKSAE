// Multi-frame adjudication: measure the navbar mark's rendered contrast over N independent
// captures (the backdrop is video, so it varies), plus the footer, plus the disc's appearance.
// Reports design-intent vs rendered separately, and the worst case across frames.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { analyse } = require("./locate2.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum, ratio } = require("./inksweep.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;
const FRAMES = Number(process.argv[2] || 8);

function shot(url, png, size, extra = []) {
  const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-mf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  fs.mkdirSync(ud, { recursive: true });
  try {
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
      "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
      { stdio: "ignore", timeout: 180000 });
  } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }
}

// Disc appearance vs immediately surrounding glass, using the located bbox.
function discLook(png, bb) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const disc = [], glass = [];
  for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
    const c = px(x, y);
    const gg = Math.sqrt((c[0] - 34) ** 2 + (c[1] - 39) ** 2 + (c[2] - 34) ** 2);
    if (gg < 22) disc.push(c);
  }
  // glass: ring from +4 to +10 px outside the bbox
  for (let d = 4; d <= 10; d++) {
    for (let x = bb.x0 - d; x <= bb.x1 + d; x++) {
      for (const y of [bb.y0 - d, bb.y1 + d]) if (x >= 0 && x < W && y >= 0 && y < H) glass.push(px(x, y));
    }
    for (let y = bb.y0 - d; y <= bb.y1 + d; y++) {
      for (const x of [bb.x0 - d, bb.x1 + d]) if (x >= 0 && x < W && y >= 0 && y < H) glass.push(px(x, y));
    }
  }
  const avg = (a) => a.length ? [0, 1, 2].map(k => a.reduce((s, c) => s + c[k], 0) / a.length) : null;
  const hex = (c) => c ? "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("") : null;
  const da = avg(disc), ga = avg(glass);
  // hard-edge: largest radial luminance step crossing the disc boundary
  const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, r = (bb.x1 - bb.x0 + 1) / 2;
  let maxJump = 0;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * 2 * Math.PI; let prev = null;
    for (let rr = 0.5; rr <= 2.2; rr += 0.1) {
      const x = Math.round(cx + Math.cos(a) * r * rr), y = Math.round(cy + Math.sin(a) * r * rr);
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const l = lum(...px(x, y));
      if (prev !== null && Math.abs(l - prev) > maxJump) maxJump = Math.abs(l - prev);
      prev = l;
    }
  }
  return {
    discPx: disc.length, glassPx: glass.length,
    discAvg: hex(da), discLum: da ? lum(...da) : null,
    glassAvg: hex(ga), glassLum: ga ? lum(...ga) : null,
    discVsGlassContrast: da && ga ? ratio(lum(...da), lum(...ga)) : null,
    maxRadialJump: maxJump,
  };
}

(async () => {
  const R = { frames: FRAMES, perFrame: [], cleanup: null };
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("server did not start: " + s.logFile);
    R.url = s.url; console.log("server:", s.url);

    for (let i = 0; i < FRAMES; i++) {
      const png = path.join(OUT, `mf-${String(i).padStart(2, "0")}.png`);
      shot(s.url, png, [1440, 6400]);
      const a = analyse(png);
      const nav = a.marks.find(m => m.where === "navbar");
      const foot = a.marks.find(m => m.where === "footer");
      const rec = { i, png, navbar: null, footer: null };
      if (nav) {
        const look = discLook(png, nav.bbox);
        rec.navbar = {
          bbox: nav.bbox, inkPx: nav.inkPx, corePct: nav.coreFractionPct,
          designIntent: nav.designIntentRatio,
          renderedVsDisc_ALL: nav.renderedVsDisc_ALL, renderedVsDisc_CORE: nav.renderedVsDisc_CORE,
          inkLumMedianAll: nav.inkLumMedianAll, discLum: nav.discLum,
          surroundMed: nav.surroundMed, look,
        };
      }
      if (foot) {
        rec.footer = {
          bbox: foot.bbox, inkPx: foot.inkPx, corePct: foot.coreFractionPct,
          designIntent: foot.designIntentRatio,
          renderedVsSurround_ALL: foot.renderedVsSurround_ALL,
          renderedVsSurround_p5: foot.renderedVsSurround_p5,
          inkLumMedianAll: foot.inkLumMedianAll, surroundMed: foot.surroundMed,
        };
      }
      R.perFrame.push(rec);
      const n = rec.navbar, f = rec.footer;
      console.log(`frame ${i}: NAV rendered(all)=${n?.renderedVsDisc_ALL?.toFixed(3)} (core)=${n?.renderedVsDisc_CORE?.toFixed(3)} intent=${n?.designIntent?.toFixed(3)} discLum=${n?.discLum?.toFixed(4)} | FOOT rendered=${f?.renderedVsSurround_ALL?.toFixed(3)} p5=${f?.renderedVsSurround_p5?.toFixed(3)}`);
    }

    const nums = (arr) => arr.filter(v => typeof v === "number" && isFinite(v));
    const stat = (arr) => { const a = nums(arr).sort((x, y) => x - y); return a.length ? { n: a.length, min: a[0], med: a[Math.floor(a.length / 2)], max: a[a.length - 1] } : null; };
    R.summary = {
      navbar_designIntent: stat(R.perFrame.map(f => f.navbar?.designIntent)),
      navbar_renderedVsDisc_ALL: stat(R.perFrame.map(f => f.navbar?.renderedVsDisc_ALL)),
      navbar_renderedVsDisc_CORE: stat(R.perFrame.map(f => f.navbar?.renderedVsDisc_CORE)),
      footer_rendered: stat(R.perFrame.map(f => f.footer?.renderedVsSurround_ALL)),
      footer_p5: stat(R.perFrame.map(f => f.footer?.renderedVsSurround_p5)),
      discVsGlass: stat(R.perFrame.map(f => f.navbar?.look?.discVsGlassContrast)),
      maxRadialJump: stat(R.perFrame.map(f => f.navbar?.look?.maxRadialJump)),
      navbarSurroundMed: stat(R.perFrame.map(f => f.navbar?.surroundMed)),
    };
    console.log("\n=== SUMMARY over " + FRAMES + " frames ===");
    console.log(JSON.stringify(R.summary, null, 2));
    const worstRendered = R.summary.navbar_renderedVsDisc_ALL?.min;
    console.log(`\nNAVBAR worst rendered (all-px) = ${worstRendered?.toFixed(3)}:1 -> ${worstRendered >= 3 ? "PASS >=3:1" : "FAIL <3:1"}`);
    const worstCore = R.summary.navbar_renderedVsDisc_CORE?.min;
    console.log(`NAVBAR worst rendered (core-only) = ${worstCore?.toFixed(3)}:1 -> ${worstCore >= 3 ? "PASS >=3:1" : "FAIL <3:1"}`);
    const wf = R.summary.footer_rendered?.min;
    console.log(`FOOTER worst rendered = ${wf?.toFixed(3)}:1 -> ${wf >= 3 ? "PASS >=3:1" : "FAIL <3:1"}`);
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "multiframe-contrast.json"), JSON.stringify(R, null, 2));
  console.log("\nWROTE multiframe-contrast.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
