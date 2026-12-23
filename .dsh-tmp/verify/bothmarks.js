// FOOTER mark, final attempt: start server, capture at device-scale 1 with a tall window so the
// footer is inside the image, locate the mark, and measure contrast against its real backdrop.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { evaluate } = require("./cdpws.js");
const { analyse } = require("./contrast3.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;
const BRAND = [125, 138, 80];
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

function capture(url, png, w, h, extra = []) {
  const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(ud, { recursive: true });
  try {
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
      "--force-device-scale-factor=1", "--virtual-time-budget=9000", ...extra,
      `--screenshot=${png}`, `--window-size=${w},${h}`, url], { stdio: "ignore", timeout: 240000 });
  } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }
}

function bandsOf(png) {
  const img = loadPNG(png);
  const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
  const rows = new Array(img.H).fill(0);
  for (let y = 0; y < img.H; y++) for (let x = 0; x < img.W; x++) {
    const c = px(x, y);
    if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) rows[y]++;
  }
  const bands = []; let cur = null;
  for (let y = 0; y < img.H; y++) {
    if (rows[y] > 0) { if (!cur) cur = { a: y, b: y, n: 0 }; cur.b = y; cur.n += rows[y]; }
    else if (cur && y - cur.b > 25) { bands.push(cur); cur = null; }
  }
  if (cur) bands.push(cur);
  return { img, bands, px };
}

(async () => {
  const R = {};
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("no server");
    console.log("server:", s.url);

    const docPos = await evaluate({
      url: s.url, port: 9441, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => ({ marks:[...document.querySelectorAll('div[role="img"]')].map(d=>{const r=d.getBoundingClientRect();
        return {inFooter:!!d.closest('footer'), dx:+r.x.toFixed(1), dy:+(r.y+window.scrollY).toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1)};}),
        docH:document.documentElement.scrollHeight, innerW:window.innerWidth, dpr:window.devicePixelRatio }))()`,
      settleMs: 2000,
    });
    R.docPos = docPos;
    console.log("docPos:", JSON.stringify(docPos));

    // Try several window sizes; pick the capture where the footer mark is actually visible.
    const attempts = [[760, 6200], [1440, 6200], [760, 12000]];
    let best = null;
    for (const [w, h] of attempts) {
      const png = path.join(OUT, `footcap-${w}x${h}.png`);
      capture(s.url, png, w, h);
      const { img, bands } = bandsOf(png);
      const tall = bands.filter(b => b.b - b.a + 1 >= 20 && b.b - b.a + 1 <= 44);
      console.log(`  capture ${w}x${h} -> image ${img.W}x${img.H}: ${tall.length} mark band(s) ${JSON.stringify(tall.map(b => `y${b.a}..${b.b}`))}`);
      if (tall.length >= 2) { best = { png, img, bands: tall, w, h }; break; }
      if (!best && tall.length >= 1) best = { png, img, bands: tall, w, h };
    }
    if (!best) throw new Error("could not capture the footer mark");

    // The footer mark is the LOWEST band.
    const sorted = [...best.bands].sort((a, b) => a.a - b.a);
    const footBand = sorted[sorted.length - 1];
    const navBand = sorted[0];
    console.log(`\nchosen capture ${best.w}x${best.h} (image ${best.img.W}x${best.img.H})`);
    console.log(`navbar band y${navBand.a}..${navBand.b} | footer band y${footBand.a}..${footBand.b}`);

    const { px, img } = bandsOf(best.png);
    const measureBand = (band, label) => {
      let x0 = 1e9, x1 = -1;
      for (let y = band.a; y <= band.b; y++) for (let x = 0; x < img.W; x++) {
        const c = px(x, y);
        if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
      }
      const half = Math.ceil((x1 - x0 + 1) / 2) + 6;
      return analyse(best.png, (x0 + x1) / 2, (band.a + band.b) / 2, half, label);
    };

    R.navbar = measureBand(navBand, "NAVBAR");
    R.footer = footBand === navBand ? null : measureBand(footBand, "FOOTER");

    for (const [k, a] of [["NAVBAR", R.navbar], ["FOOTER", R.footer]]) {
      if (!a) { console.log(`\n${k}: not measurable`); continue; }
      console.log(`\n===== ${k} =====`);
      console.log(`  inkPx=${a.inkPx} corePx=${a.corePx} (${a.corePct}%) size ok`);
      console.log(`  design-intent        = ${a.designIntent}:1`);
      console.log(`  effective backdrop   = ${a.effectiveBackdrop} (lum ${a.effectiveBackdropLum?.toFixed(4)}, n=${a.effectiveBackdropPx})`);
      console.log(`  RENDERED all-ink     = ${a.renderedVsEffective_ALL}:1 -> ${a.renderedVsEffective_ALL >= 3 ? "PASS" : "FAIL"}`);
      console.log(`  RENDERED core-ink    = ${a.renderedVsEffective_CORE}:1 -> ${a.renderedVsEffective_CORE >= 3 ? "PASS" : "FAIL"}`);
      console.log(`  per-pixel local: min=${a.perPixelRatio_min?.toFixed(2)} p5=${a.perPixelRatio_p5?.toFixed(2)} med=${a.perPixelRatio_med?.toFixed(2)} p95=${a.perPixelRatio_p95?.toFixed(2)}`);
      console.log(`  adjacenct non-ink top: ${JSON.stringify(a.adjacentNonInk.slice(0, 3))}`);
    }
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "footer-and-navbar-final.json"), JSON.stringify(R, null, 2));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
