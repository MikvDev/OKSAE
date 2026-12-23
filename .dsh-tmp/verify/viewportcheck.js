// Measure the FOOTER mark using a viewport that MATCHES the real layout (754px wide),
// scrolled to the footer, at the mark's true viewport position. Also measure the navbar mark
// in the same 754-wide render for consistency.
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

function measureAt(png, cx, cy, half, label) {
  const img = loadPNG(png);
  const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
  const x0 = Math.round(cx - half), y0 = Math.round(cy - half);
  const x1 = Math.round(cx + half), y1 = Math.round(cy + half);
  const ink = [], core = [], hist = new Map();
  let bx0 = 1e9, bx1 = -1, by0 = 1e9, by1 = -1;
  for (let y = Math.max(0, y0); y <= Math.min(img.H - 1, y1); y++)
    for (let x = Math.max(0, x0); x <= Math.min(img.W - 1, x1); x++) {
      const c = px(x, y);
      const isInk = d(c, BRAND) < 60 && (c[1] - c[2]) > 25;
      if (isInk) {
        ink.push(c); if (d(c, BRAND) <= 15) core.push(c);
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
      } else {
        const k = c.map(v => Math.round(v / 4) * 4).join(",");
        const e = hist.get(k) || { n: 0, c: k.split(",").map(Number) }; e.n++; hist.set(k, e);
      }
    }
  const bg = [...hist.values()].sort((a, b) => b.n - a.n)[0];
  const med = (arr) => { const a = arr.map(c => lum(...c)).sort((p, q) => p - q); return a.length ? a[Math.floor(a.length / 2)] : null; };
  const hex = (c) => c ? "#" + c.map(v => v.toString(16).padStart(2, "0")).join("") : null;
  return {
    label, searchWindow: `${x0},${y0}..${x1},${y1}`,
    inkPx: ink.length, corePx: core.length,
    corePct: ink.length ? +(100 * core.length / ink.length).toFixed(1) : 0,
    inkBBox: ink.length ? `${bx0},${by0}..${bx1},${by1} (${bx1 - bx0 + 1}x${by1 - by0 + 1})` : null,
    inkLumALL: med(ink), inkLumCORE: core.length ? med(core) : null,
    bgDominant: bg ? hex(bg.c) : null, bgPx: bg ? bg.n : 0, bgLum: bg ? lum(...bg.c) : null,
    designIntent: +ratio(lum(...BRAND), lum(...GRAPH)).toFixed(3),
    renderedVsBg_ALL: (ink.length && bg) ? +ratio(med(ink), lum(...bg.c)).toFixed(3) : null,
    renderedVsBg_CORE: (core.length && bg) ? +ratio(med(core), lum(...bg.c)).toFixed(3) : null,
  };
}

(async () => {
  const R = { captures: [] };
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("no server");
    console.log("server:", s.url);

    // navbar mark in a default viewport
    const navPos = await evaluate({
      url: s.url, port: 9421, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => { const o=[...document.querySelectorAll('div[role="img"]')].map(d=>{const r=d.getBoundingClientRect();
        return {inFooter:!!d.closest('footer'), x:+r.x.toFixed(1), y:+r.y.toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1)};});
        return { marks:o, innerW:window.innerWidth, innerH:window.innerHeight }; })()`, settleMs: 2200,
    });
    console.log("navbar viewport state:", JSON.stringify(navPos));

    const shot = (png, size, extra = []) => {
      const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-vp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
      fs.mkdirSync(ud, { recursive: true });
      try {
        execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
          "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, s.url],
          { stdio: "ignore", timeout: 180000 });
      } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }
      return png;
    };

    // 1) navbar: normal 754x440-ish viewport (the real one)
    const pNav = shot(path.join(OUT, "vp-nav.png"), [754, 440]);
    const navM = navPos.marks.find(m => !m.inFooter);
    const navRes = measureAt(pNav, navM.x + navM.w / 2, navM.y + navM.h / 2, 20, "NAVBAR (754x440 viewport)");
    R.captures.push({ png: pNav, size: [754, 440], navRes });
    console.log("\nNAVBAR:", JSON.stringify(navRes, null, 2));

    // 2) footer: scrolled viewport. Use CDP to find the viewport coords after scrolling,
    //    then reproduce the same scroll in a screenshot via a fragment jump is unreliable,
    //    so instead render a TALL viewport that matches the real width (754) so the
    //    document position is directly usable.
    const docPos = await evaluate({
      url: s.url, port: 9422, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => ({ marks:[...document.querySelectorAll('div[role="img"]')].map(d=>{const r=d.getBoundingClientRect();
        return {inFooter:!!d.closest('footer'), dx:+r.x.toFixed(1), dy:+(r.y+window.scrollY).toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1)};}),
        docH: document.documentElement.scrollHeight, innerW: window.innerWidth }))()`, settleMs: 1500,
    });
    console.log("\ndocument positions (754-wide):", JSON.stringify(docPos));
    const fm = docPos.marks.find(m => m.inFooter);
    const tallH = Math.min(9000, Math.ceil(docPos.docH) + 20);
    const pFoot = shot(path.join(OUT, "vp-foot.png"), [754, tallH]);
    const footRes = measureAt(pFoot, fm.dx + fm.w / 2, fm.dy + fm.h / 2, 20, `FOOTER (754x${tallH} viewport)`);
    R.captures.push({ png: pFoot, size: [754, tallH], docPos, footRes });
    console.log("\nFOOTER:", JSON.stringify(footRes, null, 2));

    console.log("\n================ VERDICT ================");
    console.log(`NAVBAR design-intent=${navRes.designIntent}:1  rendered ALL=${navRes.renderedVsBg_ALL}:1 (${navRes.renderedVsBg_ALL >= 3 ? "PASS" : "FAIL"})  rendered CORE=${navRes.renderedVsBg_CORE}:1 (${navRes.renderedVsBg_CORE >= 3 ? "PASS" : "FAIL"})`);
    console.log(`FOOTER design-intent=${footRes.designIntent}:1  rendered ALL=${footRes.renderedVsBg_ALL}:1 (${footRes.renderedVsBg_ALL >= 3 ? "PASS" : "FAIL"})  rendered CORE=${footRes.renderedVsBg_CORE}:1 (${footRes.renderedVsBg_CORE >= 3 ? "PASS" : "FAIL"})`);
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "viewport-contrast.json"), JSON.stringify(R, null, 2));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
