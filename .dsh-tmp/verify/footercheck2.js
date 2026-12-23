// Capture the FOOTER in-viewport (scrolled) so the footer mark is measurable at a known offset.
// Uses CDP to scroll, then a screenshot at a normal viewport size.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { evaluate } = require("./cdpws.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum, ratio } = require("./inksweep.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;
const BRAND = [125, 138, 80], GRAPH = [34, 39, 34];
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

(async () => {
  let s;
  const R = {};
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("no server");
    console.log("server:", s.url);

    // Find the footer mark's position IN VIEWPORT coordinates after scrolling to the footer.
    const pos = await evaluate({
      url: s.url, port: 9411,
      waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => {
        const f = document.querySelector('footer');
        f.scrollIntoView({ block: 'end' });
        return new Promise(res => setTimeout(() => {
          const out = [];
          document.querySelectorAll('div[role="img"]').forEach(d => {
            const r = d.getBoundingClientRect();
            out.push({ inFooter: !!d.closest('footer'), vx: +r.x.toFixed(1), vy: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1),
              stroke: (()=>{const c=d.querySelector('circle');return c?c.getAttribute('stroke'):null;})() });
          });
          res({ marks: out, scrollY: window.scrollY, innerH: window.innerHeight, innerW: window.innerWidth,
                footerBg: getComputedStyle(f).backgroundColor });
        }, 900));
      })()`, settleMs: 1200,
    });
    R.footerPosition = pos;
    console.log("footer position:", JSON.stringify(pos, null, 2));

    // screenshot WITHOUT scrolling (headless screenshot captures from top) — instead set a
    // viewport that is tall enough AND use --window-size so the whole page is one image.
    const png = path.join(OUT, "footer-view.png");
    const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-fv-${Date.now()}`);
    fs.mkdirSync(ud, { recursive: true });
    try {
      execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
        "--virtual-time-budget=9000", `--screenshot=${png}`, "--window-size=1440,900", s.url], { stdio: "ignore", timeout: 180000 });
    } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }

    // The mark's vertical position in the SHORT viewport equals its document y minus scrollY
    // only if we scrolled. Since the screenshot is unscrolled, use the document position.
    const footMark = pos.marks.find(m => m.inFooter);
    console.log("footer mark (viewport coords after scroll):", JSON.stringify(footMark));

    // Measure using the VIEWPORT position from the scrolled CDP state is invalid for an
    // unscrolled screenshot; instead measure at the document position directly.
    const docPos = await evaluate({
      url: s.url, port: 9412, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => [...document.querySelectorAll('div[role="img"]')].map(d => {
        const r = d.getBoundingClientRect();
        return { inFooter: !!d.closest('footer'), dx: +r.x.toFixed(1), dy: +(r.y + window.scrollY).toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
      }))()`, settleMs: 1500,
    });
    R.documentPositions = docPos;
    console.log("document positions:", JSON.stringify(docPos));

    // Use the TALL screenshot for the footer, at the document position.
    const tall = path.join(OUT, "mf-00.png");
    const fm = docPos.find(m => m.inFooter);
    const img = loadPNG(tall);
    console.log("tall capture:", img.W + "x" + img.H);
    const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
    // scan a generous window around the reported position for brand-green pixels
    let found = [], x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, ink = [], core = [];
    const wy0 = Math.max(0, Math.round(fm.dy) - 60), wy1 = Math.min(img.H - 1, Math.round(fm.dy) + 100);
    for (let y = wy0; y <= wy1; y++) for (let x = 0; x < Math.min(img.W, 400); x++) {
      const c = px(x, y);
      if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25) {
        found.push([x, y]); ink.push(c); if (d(c, BRAND) <= 15) core.push(c);
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    console.log(`footer brand-green pixels found: ${found.length}`);
    if (found.length) {
      console.log(`  bbox x${x0}..${x1} y${y0}..${y1} = ${x1 - x0 + 1}x${y1 - y0 + 1}`);
      // background = dominant colour in the bbox that is not ink
      const hist = new Map();
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const c = px(x, y); if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25) continue;
        const k = c.map(v => Math.round(v / 4) * 4).join(","); const e = hist.get(k) || { n: 0, c: k.split(",").map(Number) }; e.n++; hist.set(k, e);
      }
      const bg = [...hist.values()].sort((a, b) => b.n - a.n)[0];
      const medL = (arr) => { const a = arr.map(c => lum(...c)).sort((p, q2) => p - q2); return a[Math.floor(a.length / 2)]; };
      const bgh = "#" + bg.c.map(v => v.toString(16).padStart(2, "0")).join("");
      console.log(`  bg dominant ${bgh} n=${bg.n} lum=${lum(...bg.c).toFixed(4)}`);
      console.log(`  ink median lum ALL=${medL(ink).toFixed(4)} CORE=${core.length ? medL(core).toFixed(4) : "n/a"} corePx=${core.length}/${ink.length}`);
      R.footerMeasure = {
        bbox: { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 },
        inkPx: ink.length, corePx: core.length,
        inkLumMedianALL: medL(ink), inkLumMedianCORE: core.length ? medL(core) : null,
        bgDominant: bgh, bgLum: lum(...bg.c),
        designIntent: +ratio(lum(...BRAND), lum(...GRAPH)).toFixed(3),
        renderedVsBg_ALL: +ratio(medL(ink), lum(...bg.c)).toFixed(3),
        renderedVsBg_CORE: core.length ? +ratio(medL(core), lum(...bg.c)).toFixed(3) : null,
      };
      console.log("\nFOOTER VERDICT:", JSON.stringify(R.footerMeasure, null, 2));
    }
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "footer-contrast.json"), JSON.stringify(R, null, 2));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
