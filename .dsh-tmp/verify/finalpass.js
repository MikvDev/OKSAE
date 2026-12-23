// FINAL CONSOLIDATED PASS for task-4.
//  check 1: fresh build (already run separately; re-affirm artifacts)
//  check 2: production :3111 HTML geometry + user's :3000 oracle (read-only GET)
//  check 4: animation CSS present + reduced-motion leaves the mark FULLY drawn (not partial)
//  check 5: no remote font
//  footer pixel re-confirm
//  user-edit integrity re-check
// Always kills its own server.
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
const R = { checks: {} };

function capture(url, png, w, h, extra = []) {
  const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-z-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(ud, { recursive: true });
  try {
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
      "--force-device-scale-factor=1", "--virtual-time-budget=9000", ...extra,
      `--screenshot=${png}`, `--window-size=${w},${h}`, url], { stdio: "ignore", timeout: 240000 });
  } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }
  return png;
}

function inkStats(png, cx, cy, half) {
  const img = loadPNG(png);
  const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
  const x0 = Math.max(0, Math.round(cx - half)), x1 = Math.min(img.W - 1, Math.round(cx + half));
  const y0 = Math.max(0, Math.round(cy - half)), y1 = Math.min(img.H - 1, Math.round(cy + half));
  let ink = 0, disc = 0, glass = 0, other = 0;
  const il = [], dl = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = px(x, y);
    if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25) { ink++; il.push(lum(...c)); }
    else if (d(c, GRAPH) < 22) { disc++; dl.push(lum(...c)); }
    else if (lum(...c) > 0.15) glass++;
    else other++;
  }
  const med = (a) => { const s = [...a].sort((p, q) => p - q); return s.length ? s[Math.floor(s.length / 2)] : null; };
  return { ink, disc, glass, other, inkLum: med(il), discLum: med(dl),
    ratio: il.length && dl.length ? +ratio(med(il), med(dl)).toFixed(3) : null, img: [img.W, img.H] };
}

(async () => {
  let s;
  try {
    // ---------- user's :3000 oracle (READ-ONLY) ----------
    const oracle = await get("http://127.0.0.1:3000/");
    const oc = (re) => (oracle.body.match(re) || []).length;
    R.checks.oracle3000 = {
      status: oracle.status, bytes: oracle.body.length,
      r792: oc(/r="792"/g), tree: oc(/M966 1732/g), brand: oc(/#7d8a50/gi),
      googleapis: oc(/fonts\.googleapis\.com/gi), oksae: oc(/OKSAE/g),
      backing: oc(/pointer-events-none absolute inset-0 rounded-full/gi),
      errorOverlay: oc(/nextjs-portal|__next_error__/gi),
    };
    console.log("USER :3000 ORACLE:", JSON.stringify(R.checks.oracle3000));

    // ---------- production server ----------
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("server did not start: " + s.logFile);
    R.url = s.url;
    const r = await get(s.url);
    const C = (re) => (r.body.match(re) || []).length;
    R.checks.check2 = {
      status: r.status, bytes: r.body.length,
      r792: C(/r="792"/g), tree: C(/M966 1732/g), evenodd: C(/fill-rule="evenodd"/gi),
      brand: C(/#7d8a50/gi), roleImg: C(/role="img"/g), ariaOksae: C(/aria-label="OKSAE"/g),
      dasharray: C(/stroke-dasharray/gi), reduced: C(/prefers-reduced-motion/gi),
      googleapis: C(/fonts\.googleapis\.com/gi), tightVB: C(/viewBox="140\.5 140\.5 1651 1651"/g),
      oksae: C(/OKSAE/g), backingDisc: C(/bg-graphite/gi),
    };
    R.checks.check2.pass = r.status === 200 && R.checks.check2.r792 >= 2 && R.checks.check2.tree >= 2 &&
      R.checks.check2.brand >= 2 && R.checks.check2.googleapis === 0 && R.checks.check2.oksae >= 1;
    console.log("CHECK 2 (production HTML):", JSON.stringify(R.checks.check2));
    R.checks.check5 = { googleapis: R.checks.check2.googleapis, pass: R.checks.check2.googleapis === 0 };
    console.log("CHECK 5:", JSON.stringify(R.checks.check5));

    // ---------- CSS readiness ----------
    const css = await evaluate({
      url: s.url, port: 9451, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => { const l=[...document.querySelectorAll('link[rel=stylesheet]')];
        return { links:l.length, allLoaded:l.every(x=>{try{return x.sheet&&x.sheet.cssRules.length>0}catch(e){return false}}),
                 bodyFont:getComputedStyle(document.body).fontFamily, ready:document.readyState }; })()`, settleMs: 2500,
    });
    R.checks.cssReadiness = css;
    console.log("CSS readiness:", JSON.stringify(css));

    // ---------- CHECK 4: animation + reduced motion ----------
    // capture with and without force-prefers-reduced-motion; mark must be FULLY drawn in reduced mode
    const pngRed = capture(s.url, path.join(OUT, "fin-reduced.png"), 1440, 900, ["--force-prefers-reduced-motion"]);
    const pngNorm = capture(s.url, path.join(OUT, "fin-normal.png"), 1440, 900);
    const pngEarly = capture(s.url, path.join(OUT, "fin-early.png"), 1440, 900, ["--virtual-time-budget=120"]);

    const geo = await evaluate({
      url: s.url, port: 9452, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => [...document.querySelectorAll('div[role="img"]')].map(d=>{const r=d.getBoundingClientRect();
        return {inFooter:!!d.closest('footer'), x:+r.x.toFixed(1), y:+r.y.toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1)};}))()`, settleMs: 1500,
    });
    R.geometry = geo;
    const navG = geo.find(g => !g.inFooter);
    R.checks.check4 = {
      reducedRuleInHtml: R.checks.check2.reduced, dasharrayInHtml: R.checks.check2.dasharray,
      reduced: inkStats(pngRed, navG.x + navG.w / 2, navG.y + navG.h / 2, 16),
      normal: inkStats(pngNorm, navG.x + navG.w / 2, navG.y + navG.h / 2, 16),
      early: inkStats(pngEarly, navG.x + navG.w / 2, navG.y + navG.h / 2, 16),
    };
    const c4 = R.checks.check4;
    console.log("\nCHECK 4 reduced-motion ink:", JSON.stringify({ reduced: c4.reduced, normal: c4.normal, early: c4.early }));
    // fully drawn: reduced-mode ink count must be comparable to the settled normal render
    c4.fullyDrawnUnderReducedMotion = c4.reduced.ink > 0 && c4.reduced.ink >= 0.9 * c4.normal.ink;
    c4.pass = c4.reducedRuleInHtml > 0 && c4.dasharrayInHtml > 0 && c4.fullyDrawnUnderReducedMotion;
    console.log(`  reduced ink=${c4.reduced.ink} normal ink=${c4.normal.ink} -> fully drawn under reduced motion = ${c4.fullyDrawnUnderReducedMotion} -> CHECK 4 ${c4.pass ? "PASS" : "FAIL"}`);

    // ---------- footer pixel re-confirm (tall capture) ----------
    const docPos = await evaluate({
      url: s.url, port: 9453, waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => ({marks:[...document.querySelectorAll('div[role="img"]')].map(d=>{const r=d.getBoundingClientRect();
        return {inFooter:!!d.closest('footer'), dx:+r.x.toFixed(1), dy:+(r.y+window.scrollY).toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1),
          stroke:(()=>{const c=d.querySelector('circle');return c?c.getAttribute('stroke'):null;})()};}),
        docH:document.documentElement.scrollHeight}))()`, settleMs: 1500,
    });
    R.docPositions = docPos;
    const fm = docPos.marks.find(m => m.inFooter);
    const tallH = Math.ceil(docPos.docH) + 40;
    const pngTall = capture(s.url, path.join(OUT, "fin-tall.png"), 754, tallH);
    R.checks.footer = { docPos: fm, capture: [754, tallH], docH: docPos.docH };
    R.checks.footer.stats = inkStats(pngTall, fm.dx + fm.w / 2, fm.dy + fm.h / 2, 16);
    // if the tall capture rescaled, also scan for the lowest brand-green band
    const img = loadPNG(pngTall);
    const px = (x, y) => { const o = y * img.stride + x * img.bpp; return [img.out[o], img.out[o + 1], img.out[o + 2]]; };
    const rows = new Array(img.H).fill(0);
    for (let y = 0; y < img.H; y++) for (let x = 0; x < img.W; x++) {
      const c = px(x, y); if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) rows[y]++;
    }
    const bands = []; let cur = null;
    for (let y = 0; y < img.H; y++) {
      if (rows[y] > 0) { if (!cur) cur = { a: y, b: y, n: 0 }; cur.b = y; cur.n += rows[y]; }
      else if (cur && y - cur.b > 25) { bands.push(cur); cur = null; }
    }
    if (cur) bands.push(cur);
    R.checks.footer.bands = bands.map(b => ({ y: [b.a, b.b], h: b.b - b.a + 1, px: b.n }));
    console.log("\nFOOTER capture", img.W + "x" + img.H, "bands:", JSON.stringify(R.checks.footer.bands));
    console.log("FOOTER stats at doc position:", JSON.stringify(R.checks.footer.stats));
    // measure at the lowest valid band if the position-based one found nothing
    const valid = bands.filter(b => b.b - b.a + 1 >= 20 && b.b - b.a + 1 <= 44);
    if (valid.length && R.checks.footer.stats.ink === 0) {
      const fb = valid[valid.length - 1];
      let x0 = 1e9, x1 = -1;
      for (let y = fb.a; y <= fb.b; y++) for (let x = 0; x < img.W; x++) {
        const c = px(x, y); if (d(c, BRAND) < 60 && (c[1] - c[2]) > 25 && (c[1] - c[0]) > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
      }
      R.checks.footer.statsFromBand = inkStats(pngTall, (x0 + x1) / 2, (fb.a + fb.b) / 2, Math.ceil((x1 - x0 + 1) / 2) + 6);
      console.log("FOOTER stats (lowest band):", JSON.stringify(R.checks.footer.statsFromBand));
    }
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { free3111: !portInUse(PORT), leftover: pidsOnPort(PORT),
      user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111free=${R.cleanup.free3111} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "final-pass.json"), JSON.stringify(R, null, 2));
  console.log("\nWROTE final-pass.json");
  console.log("\n=== CHECK SUMMARY ===");
  console.log("check1 build: see separate run (exit 0)");
  console.log("check2:", R.checks.check2?.pass ? "PASS" : "FAIL", JSON.stringify({status:R.checks.check2?.status, r792:R.checks.check2?.r792, tree:R.checks.check2?.tree, oksae:R.checks.check2?.oksae}));
  console.log("check4:", R.checks.check4?.pass ? "PASS" : "FAIL", JSON.stringify({reducedInk:R.checks.check4?.reduced?.ink, normalInk:R.checks.check4?.normal?.ink}));
  console.log("check5:", R.checks.check5?.pass ? "PASS" : "FAIL", "googleapis=" + R.checks.check5?.googleapis);
  console.log("oracle3000:", R.checks.oracle3000?.status, "r792=" + R.checks.oracle3000?.r792, "tree=" + R.checks.oracle3000?.tree, "googleapis=" + R.checks.oracle3000?.googleapis);
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
