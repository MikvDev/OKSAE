// CORRECTED end-to-end render check. The CDP chain proves both marks are 28x28 on the live page.
// Now: capture the live page at the SAME viewport width CDP used and measure BOTH marks by
// locating the actual marks, using the CDP-reported positions to define regions (grounded, not guessed).
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { evaluate } = require("./cdpws.js");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const LIVE = "http://127.0.0.1:3000/";

function shot(url, png, size, extra = []) {
  const ud = path.join(os.tmpdir(), `edgshot-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
    "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
    { stdio: "ignore", timeout: 150000 });
}

(async () => {
  const VW = 739, VH = 6000; // match the width CDP reported so positions line up
  // 1) get authoritative positions from the live DOM
  const geo = await evaluate({
    url: LIVE, waitFor: `document.querySelectorAll('div[role="img"]').length`,
    expression: `(() => [...document.querySelectorAll('div[role="img"]')].map(d => {
      const r = d.getBoundingClientRect();
      const c = d.querySelector('circle');
      return { inFooter: !!d.closest('footer'), ariaLabel: d.getAttribute('aria-label'),
        x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height,
        stroke: c ? c.getAttribute('stroke') : null,
        display: getComputedStyle(d).display };
    }))()`, settleMs: 1200,
  });
  console.log("CDP mark geometry:", JSON.stringify(geo, null, 2));

  const results = [];
  for (const [state, extra] of [["default", []], ["reduced-motion", ["--force-prefers-reduced-motion"]]]) {
    const png = path.join(OUT, `live-${state}-${VW}.png`);
    shot(LIVE, png, [VW, VH], extra);
    const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
    const near = (o, t, tol) => Math.abs(out[o] - t[0]) <= tol && Math.abs(out[o + 1] - t[1]) <= tol && Math.abs(out[o + 2] - t[2]) <= tol;
    console.log(`\n=== ${state}: capture ${W}x${H} ===`);
    for (const g of geo) {
      // region = mark box padded by 6px, mapped to the screenshot
      const rx = Math.max(0, Math.round(g.x) - 6), ry = Math.max(0, Math.round(g.y) - 6);
      const rw = Math.round(g.w) + 12, rh = Math.round(g.h) + 12;
      let green = 0, anyInk = 0, tot = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      // detect the background of this region as the modal colour
      const hist = new Map();
      for (let y = ry; y < Math.min(H, ry + rh); y++) for (let x = rx; x < Math.min(W, rx + rw); x++) {
        const o = y * stride + x * bpp;
        const k = [out[o], out[o + 1], out[o + 2]].map(v => Math.round(v / 8) * 8).join(",");
        hist.set(k, (hist.get(k) || 0) + 1);
      }
      const bg = [...hist.entries()].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number);
      for (let y = ry; y < Math.min(H, ry + rh); y++) for (let x = rx; x < Math.min(W, rx + rw); x++) {
        tot++;
        const o = y * stride + x * bpp;
        const d = Math.abs(out[o] - bg[0]) + Math.abs(out[o + 1] - bg[1]) + Math.abs(out[o + 2] - bg[2]);
        if (d > 24) { anyInk++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (near(o, [125, 138, 80], 25)) green++;
      }
      const rec = {
        state, where: g.inFooter ? "footer" : "navbar", ariaLabel: g.ariaLabel, stroke: g.stroke,
        region: [rx, ry, rw, rh], bg, regionPx: tot, inkPx: anyInk, greenPx: green,
        inkPct: (100 * anyInk) / tot, greenPct: (100 * green) / tot,
        inkBbox: x1 < 0 ? null : [x0, y0, x1, y1], inkBboxSize: x1 < 0 ? null : [x1 - x0 + 1, y1 - y0 + 1],
      };
      results.push(rec);
      console.log(`  ${rec.where.padEnd(7)} aria=${rec.ariaLabel} stroke=${rec.stroke} bg=${JSON.stringify(bg)} ` +
        `ink=${anyInk}/${tot} (${rec.inkPct.toFixed(1)}%) green=${green} (${rec.greenPct.toFixed(1)}%) ` +
        `inkBbox=${JSON.stringify(rec.inkBbox)} size=${JSON.stringify(rec.inkBboxSize)}`);
    }
  }
  fs.writeFileSync(path.join(OUT, "live-region-results.json"), JSON.stringify({ geo, results }, null, 2));
  console.log("\nWROTE live-region-results.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
