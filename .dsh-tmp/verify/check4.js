// CHECK 4, corrected: locate the navbar mark from the IMAGE (not a CDP rect), then compare
// normal vs --force-prefers-reduced-motion vs an early frame. Under reduced motion the mark must
// be FULLY drawn (the draw-on animation must not leave it partial).
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum } = require("./inksweep.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;
const BRAND = [125, 138, 80];
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

function capture(url, png, w, h, extra = []) {
  const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-c4-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(ud, { recursive: true });
  try {
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
      "--force-device-scale-factor=1", ...extra, `--screenshot=${png}`, `--window-size=${w},${h}`, url],
      { stdio: "ignore", timeout: 240000 });
  } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }
  return png;
}

// locate the navbar mark in the image by scanning the top ~120 rows for brand-green pixels
function navInk(png) {
  const img = loadPNG(png);
  const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
  let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  const maxY = Math.min(img.H, 140);
  for (let y = 0; y < maxY; y++) for (let x = 0; x < img.W; x++) {
    const c = px(x, y);
    if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) {
      n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return { ink: n, bbox: n ? [x0, y0, x1, y1] : null, w: n ? x1 - x0 + 1 : 0, h: n ? y1 - y0 + 1 : 0, img: [img.W, img.H] };
}

// count ink within the mark's own bbox plus a small margin
function inkNear(png, bb, margin = 3) {
  const img = loadPNG(png);
  const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
  let n = 0;
  for (let y = Math.max(0, bb[1] - margin); y <= Math.min(img.H - 1, bb[3] + margin); y++)
    for (let x = Math.max(0, bb[0] - margin); x <= Math.min(img.W - 1, bb[2] + margin); x++) {
      const c = px(x, y); if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) n++;
    }
  return n;
}

(async () => {
  const R = {};
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("no server");
    console.log("server:", s.url);

    // Several captures. --force-prefers-reduced-motion must still show the FULL mark.
    const variants = [
      ["settled (no flag)", [], 9000],
      ["reduced-motion", ["--force-prefers-reduced-motion"], 9000],
      ["reduced-motion + early budget", ["--force-prefers-reduced-motion"], 150],
      ["early budget only", [], 150],
    ];
    R.runs = [];
    for (const [label, extra, budget] of variants) {
      const png = path.join(OUT, `c4-${label.replace(/[^a-z0-9]+/gi, "_")}.png`);
      capture(s.url, png, 1440, 900, [...extra, `--virtual-time-budget=${budget}`]);
      const found = navInk(png);
      R.runs.push({ label, budget, flags: extra, png, ...found });
      console.log(`${label.padEnd(30)} ink=${String(found.ink).padStart(5)} bbox=${JSON.stringify(found.bbox)}`);
    }

    // The reference "fully drawn" count = the max observed (the settled normal render)
    const settled = R.runs.find(r => r.label === "settled (no flag)");
    const reduced = R.runs.find(r => r.label === "reduced-motion");
    const ref = Math.max(...R.runs.map(r => r.ink));
    R.reference = ref;
    R.reducedPctOfReference = reduced.ink / ref;
    R.pass = reduced.ink >= 0.95 * ref && settled.ink >= 0.95 * ref;
    console.log(`\nreference (max ink) = ${ref}`);
    console.log(`reduced-motion ink  = ${reduced.ink} (${(100 * reduced.ink / ref).toFixed(1)}% of reference)`);
    console.log(`settled ink         = ${settled.ink} (${(100 * settled.ink / ref).toFixed(1)}% of reference)`);
    console.log(`\nCHECK 4: ${R.pass ? "PASS - mark fully drawn under reduced motion" : "FAIL - mark not fully drawn under reduced motion"}`);

    // Also verify the CSS rule text is in the served HTML and inspect what it does
    const html = (await get(s.url)).body;
    const idx = html.indexOf("prefers-reduced-motion");
    R.cssContext = html.slice(Math.max(0, idx - 260), idx + 260);
    console.log("\nCSS context around prefers-reduced-motion:\n" + R.cssContext.replace(/\\n/g, "\n"));
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "check4.json"), JSON.stringify(R, null, 2));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
