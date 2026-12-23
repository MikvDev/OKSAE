// FOOTER mark measurement: render at a viewport, scroll to the footer via CDP, and screenshot
// the SCROLLED state. Headless Edge screenshots the viewport from the top of the document, so we
// instead use a tall viewport at the SAME width and read the mark at its document position.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { evaluate } = require("./cdpws.js");
const { analyse } = require("./contrast3.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum, ratio } = require("./inksweep.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;
const BRAND = [125, 138, 80], GRAPH = [34, 39, 34];
const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

const WIDTH = 1440;
const HEIGHT = 7000;

(async () => {
  const R = {};
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("no server");
    console.log("server:", s.url);

    // document position of the footer mark at this width
    const docPos = await evaluate({
      url: s.url, port: 9431, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => ({ marks: [...document.querySelectorAll('div[role="img"]')].map(d => {
          const r = d.getBoundingClientRect();
          return { inFooter: !!d.closest('footer'), dx: +r.x.toFixed(1), dy: +(r.y + window.scrollY).toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
        }), docH: document.documentElement.scrollHeight, innerW: window.innerWidth, innerH: window.innerHeight }))()`,
      settleMs: 2000,
    });
    R.docPos = docPos;
    console.log("docPos:", JSON.stringify(docPos));

    const png = path.join(OUT, `foot-${WIDTH}x${HEIGHT}.png`);
    const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-ft-${Date.now()}`);
    fs.mkdirSync(ud, { recursive: true });
    try {
      execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
        "--virtual-time-budget=9000", `--screenshot=${png}`, `--window-size=${WIDTH},${HEIGHT}`, s.url], { stdio: "ignore", timeout: 180000 });
    } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }

    const img = loadPNG(png);
    console.log(`capture ${img.W}x${img.H}`);
    const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };

    // The mark's document position scaled if the actual capture width differs from window.innerWidth
    const scale = img.W / docPos.innerW;
    const fm = docPos.marks.find(m => m.inFooter);
    const cy = fm.dy * scale, cx = fm.dx * scale;
    console.log(`footer mark scaled to capture: (${cx.toFixed(1)}, ${cy.toFixed(1)}) scale=${scale.toFixed(3)}`);

    // widen the search: scan the whole lower third for brand green
    let found = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    const startY = Math.floor(img.H * 0.6);
    for (let y = startY; y < img.H; y++) for (let x = 0; x < img.W; x++) {
      const c = px(x, y);
      if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) {
        found++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    console.log(`brand-green px in lower 40%: ${found}` + (found ? ` bbox ${x0},${y0}..${x1},${y1} (${x1 - x0 + 1}x${y1 - y0 + 1})` : ""));

    if (found) {
      const a = analyse(png, (x0 + x1) / 2, (y0 + y1) / 2, Math.max(18, Math.ceil((x1 - x0 + 1) / 2) + 6), "FOOTER mark");
      R.footer = a;
      console.log("\nFOOTER:", JSON.stringify(a, null, 2));
      console.log(`\nFOOTER design-intent   = ${a.designIntent}:1`);
      console.log(`FOOTER RENDERED all-ink= ${a.renderedVsEffective_ALL}:1 -> ${a.renderedVsEffective_ALL >= 3 ? "PASS" : "FAIL"}`);
      console.log(`FOOTER RENDERED core   = ${a.renderedVsEffective_CORE}:1 -> ${a.renderedVsEffective_CORE >= 3 ? "PASS" : "FAIL"}`);
      console.log(`FOOTER effective backdrop = ${a.effectiveBackdrop} (lum ${a.effectiveBackdropLum?.toFixed(4)})`);
    }
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "footer-final.json"), JSON.stringify(R, null, 2));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
