// Capture the CURRENT site state (production build on :3111) with mark geometry, then analyse:
//  - the disc/backing appearance vs the glass (lead's question b)
//  - opacity of bg-graphite (lead's question c)
//  - backdrop stats for the ink sweep (lead's question: is the ternary claim true?)
// Runs the server, screenshots default + reduced-motion, measures, always kills the server.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { geometry, localContrast } = require("./contrast2.js");
const { backdropLums, inkSweep, evaluateNamed, lum, ratio } = require("./inksweep.js");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3111;

function shot(url, png, size, extra = []) {
  const ud = path.join(process.env.TEMP || os.tmpdir(), `oksae-edge-verify-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  fs.mkdirSync(ud, { recursive: true });
  try {
    execFileSync(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu", "--hide-scrollbars",
      "--virtual-time-budget=9000", ...extra, `--screenshot=${png}`, `--window-size=${size[0]},${size[1]}`, url],
      { stdio: "ignore", timeout: 180000 });
  } finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch { } }
}

// Which CSS colour does bg-graphite resolve to, and is it opaque?
async function backingStyles(url, port) {
  return require("./cdpws.js").evaluate({
    url, port, waitFor: `document.querySelectorAll('div[role="img"]').length`,
    expression: `(() => {
      const out = [];
      document.querySelectorAll('div[role="img"]').forEach(d => {
        const wrap = d.parentElement;
        const disc = wrap ? [...wrap.children].find(c => c.tagName === 'SPAN' && c !== d) : null;
        const cs = disc ? getComputedStyle(disc) : null;
        out.push({
          inFooter: !!d.closest('footer'),
          markClass: d.className,
          wrapperTag: wrap ? wrap.tagName : null,
          wrapperClass: wrap ? wrap.className : null,
          wrapperDisplay: wrap ? getComputedStyle(wrap).display : null,
          discFound: !!disc,
          discClass: disc ? disc.className : null,
          discBgColor: cs ? cs.backgroundColor : null,
          discOpacity: cs ? cs.opacity : null,
          discPosition: cs ? cs.position : null,
          discInset: cs ? [cs.top, cs.right, cs.bottom, cs.left] : null,
          discBorderRadius: cs ? cs.borderRadius : null,
          discZIndex: cs ? cs.zIndex : null,
          discPointerEvents: cs ? cs.pointerEvents : null,
        });
      });
      return out;
    })()`, settleMs: 2500,
  });
}

// Characterise the disc's visual appearance vs the immediately surrounding glass.
function discAppearance(png, box) {
  const img = loadPNG(png); const { W, H, bpp, stride, out } = img;
  const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
  const cx = Math.round(box.x + box.w / 2), cy = Math.round(box.y + box.h / 2);
  const r = Math.max(box.w, box.h) / 2;
  // sample along rays from the centre: inside disc, just outside disc (glass)
  const rays = 24;
  const inside = [], outside = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * 2 * Math.PI;
    // inside: 0.6*r
    const ix = Math.round(cx + Math.cos(a) * r * 0.6), iy = Math.round(cy + Math.sin(a) * r * 0.6);
    if (ix >= 0 && ix < W && iy >= 0 && iy < H) inside.push(px(ix, iy));
    // outside: 1.6*r
    const ox = Math.round(cx + Math.cos(a) * r * 1.6), oy = Math.round(cy + Math.sin(a) * r * 1.6);
    if (ox >= 0 && ox < W && oy >= 0 && oy < H) outside.push(px(ox, oy));
  }
  const avg = (arr) => arr.length ? [0, 1, 2].map(k => Math.round(arr.reduce((s, c) => s + c[k], 0) / arr.length)) : null;
  const inAvg = avg(inside), outAvg = avg(outside);
  const hex = (c) => c ? "#" + c.map(v => v.toString(16).padStart(2, "0")).join("") : null;
  // hard-edge detection: walk radially and find the largest single-step luminance jump
  let maxJump = 0, jumpAt = null;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * 2 * Math.PI;
    let prev = null;
    for (let rr = 0.5; rr <= 2.0; rr += 0.05) {
      const x = Math.round(cx + Math.cos(a) * r * rr), y = Math.round(cy + Math.sin(a) * r * rr);
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const l = lum(...px(x, y));
      if (prev !== null) { const j = Math.abs(l - prev); if (j > maxJump) { maxJump = j; jumpAt = { ray: i, radiusFrac: +rr.toFixed(2), x, y }; } }
      prev = l;
    }
  }
  return {
    discCenterAvg: inAvg, discCenterHex: hex(inAvg),
    glassSurroundAvg: outAvg, glassSurroundHex: hex(outAvg),
    centerLum: inAvg ? lum(...inAvg) : null, surroundLum: outAvg ? lum(...outAvg) : null,
    lumDelta: inAvg && outAvg ? Math.abs(lum(...inAvg) - lum(...outAvg)) : null,
    contrastDiscVsGlass: inAvg && outAvg ? ratio(lum(...inAvg), lum(...outAvg)) : null,
    hexDeltaPerChannel: inAvg && outAvg ? [0, 1, 2].map(k => Math.abs(inAvg[k] - outAvg[k])) : null,
    maxRadialLuminanceJump: maxJump, jumpLocation: jumpAt,
  };
}

(async () => {
  const R = { startedAt: new Date().toISOString() };
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("server did not start: " + s.logFile);
    R.url = s.url;
    console.log("server up:", s.url);

    const r = await get(s.url);
    const C = (re) => (r.body.match(re) || []).length;
    R.html = { status: r.status, bytes: r.body.length, r792: C(/r="792"/g), tree: C(/M966 1732/g), brand: C(/#7d8a50/gi), googleapis: C(/fonts\.googleapis\.com/gi), tightVB: C(/viewBox="140\.5 140\.5 1651 1651"/g), dasharray: C(/stroke-dasharray/gi), reduced: C(/prefers-reduced-motion/gi), oksae: C(/OKSAE/g) };
    console.log("HTML:", JSON.stringify(R.html));

    R.backing = await backingStyles(s.url, 9381);
    console.log("\nBACKING STYLES:", JSON.stringify(R.backing, null, 2));

    const geo = await geometry(s.url, 9382);
    R.geometry = geo;
    console.log("\nMARK GEOMETRY:", JSON.stringify(geo));

    const png = path.join(OUT, "state-default.png");
    shot(s.url, png, [1440, 900]);
    const pngTall = path.join(OUT, "state-tall.png");
    shot(s.url, pngTall, [1440, 2600]);
    const pngRed = path.join(OUT, "state-reduced.png");
    shot(s.url, pngRed, [1440, 900], ["--force-prefers-reduced-motion"]);
    R.shots = { default: png, tall: pngTall, reduced: pngRed };

    R.perMark = [];
    for (const g of geo) {
      const c = localContrast(png, g);
      const bd = backdropLums(png, g);
      const ls = bd.map(d => d.l).sort((a, b) => a - b);
      const q = (p) => ls[Math.floor(p * (ls.length - 1))];
      const app = discAppearance(png, g);
      // if this is the navbar mark with a backing disc, also measure the DISK as the effective background
      const rec = {
        where: g.inFooter ? "footer" : "navbar", box: { x: g.x, y: g.y, w: g.w, h: g.h }, stroke: g.stroke,
        contrast: c, backdropDist: { min: ls[0], p5: q(0.05), p25: q(0.25), med: q(0.5), p75: q(0.75), p95: q(0.95), max: ls[ls.length - 1] },
        appearance: app,
      };
      R.perMark.push(rec);
      console.log(`\n${rec.where.toUpperCase()} mark @(${g.x},${g.y}) ${g.w}x${g.h}`);
      console.log(`  ink vs backdrop: median=${c.ratioMedian?.toFixed(2)}:1  worst(p5)=${c.ratioWorstP5?.toFixed(2)}:1  worst(p95)=${c.ratioWorstP95?.toFixed(2)}:1  markPx=${c.markPx}`);
      console.log(`  backdrop lum min=${ls[0].toFixed(3)} p5=${q(0.05).toFixed(3)} med=${q(0.5).toFixed(3)} p95=${q(0.95).toFixed(3)} max=${ls[ls.length - 1].toFixed(3)}`);
      console.log(`  disc centre avg=${app.discCenterHex} lum=${app.centerLum?.toFixed(3)} | glass surround avg=${app.glassSurroundHex} lum=${app.surroundLum?.toFixed(3)}`);
      console.log(`  disc-vs-glass luminance delta=${app.lumDelta?.toFixed(3)} contrast=${app.contrastDiscVsGlass?.toFixed(2)}:1 hexDelta=${JSON.stringify(app.hexDeltaPerChannel)}`);
      console.log(`  max radial luminance jump (hard edge indicator)=${app.maxRadialLuminanceJump.toFixed(3)} at ${JSON.stringify(app.jumpLocation)}`);
      // ink sweep on this backdrop
      const sw = inkSweep(bd);
      const named = evaluateNamed(bd, [["brand green", "#7d8a50"], ["sage", "#a4aa91"], ["ivory", "#f1eee5"], ["graphite", "#222722"], ["white", "#ffffff"]]);
      rec.inkSweep = { best: sw.best, top: sw.top };
      rec.namedInks = named;
      console.log(`  INK SWEEP: best single ink = ${sw.best.name} at ${sw.best.passPct.toFixed(1)}% of backdrop >=3:1`);
      for (const n of named) console.log(`    ${n.name.padEnd(12)} ${n.hex}: pass>=3:1 on ${n.passPct.toFixed(1)}% | p5ratio=${n.p5.toFixed(2)} medratio=${n.median.toFixed(2)}`);
    }
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1500));
    R.cleanup = { port3111Free: !portInUse(PORT), leftover: pidsOnPort(PORT), user3000: await get("http://127.0.0.1:3000/").then(x => x.status).catch(() => "unreachable") };
    console.log(`\nCLEANUP 3111 free=${R.cleanup.port3111Free} leftover=${JSON.stringify(R.cleanup.leftover)} user3000=${R.cleanup.user3000}`);
  }
  fs.writeFileSync(path.join(OUT, "state-analysis.json"), JSON.stringify(R, null, 2));
  console.log("\nWROTE state-analysis.json");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
