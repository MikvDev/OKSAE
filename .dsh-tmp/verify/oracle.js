// Read-only oracle probe of the USER'S dev server on port 3000. STRICTLY READ-ONLY.
// Never writes, restarts, or kills anything on :3000. GET + headless screenshot only.
const fs = require("fs"), path = require("path");
const { get, edgeShot, countGeometry, analyzeRegion, portInUse } = require("./page.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const ORACLE = "http://127.0.0.1:3000/";

function stripTags(h) { return h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, ""); }

async function probeOracle({ screenshot = true, tag = "oracle" } = {}) {
  const res = { url: ORACLE, alive: portInUse(3000), fetches: [], note: "" };
  if (!res.alive) { res.note = "oracle not listening on 3000"; return res; }
  // fetch a few times to detect HMR flux / mid-write state
  for (let i = 0; i < 3; i++) {
    try {
      const r = await get(ORACLE, 30000);
      const g = countGeometry(r.body);
      res.fetches.push({ status: r.status, bytes: r.body.length, geometry: g, hasErrorOverlay: /__next_error__|Unhandled Runtime Error|Failed to compile/i.test(r.body) });
    } catch (e) { res.fetches.push({ error: e.message }); }
    await new Promise(r => setTimeout(r, 1200));
  }
  const sizes = res.fetches.map(f => f.bytes).filter(Boolean);
  res.flux = sizes.length > 1 && Math.max(...sizes) !== Math.min(...sizes);
  res.stable = !res.flux && res.fetches.every(f => f.status === 200);
  res.note = res.flux ? "HTML size varies across fetches -> producer may be mid-write / HMR recompiling" : "stable";
  if (screenshot) {
    const png = path.join(OUT, `${tag}-3000.png`);
    try {
      edgeShot(ORACLE, png, [1440, 1200]);
      res.screenshot = png;
      // sample top navbar strip and bottom footer strip on the ivory page
      res.navStrip = analyzeRegion(png, [0, 0, 1440, 140], [241, 238, 229]);
      res.footerStrip = analyzeRegion(png, [0, 900, 1440, 300], [34, 39, 34]);
    } catch (e) { res.screenshotErr = e.message; }
  }
  return res;
}

module.exports = { probeOracle, ORACLE };

if (require.main === module) {
  (async () => {
    console.log("=== READ-ONLY oracle probe of user's dev server :3000 ===");
    const r = await probeOracle({ screenshot: true, tag: "oracle" });
    console.log(JSON.stringify({ alive: r.alive, stable: r.stable, flux: r.flux, note: r.note }, null, 2));
    r.fetches.forEach((f, i) => console.log(`fetch ${i}: ${f.error ? "ERR " + f.error : `HTTP ${f.status} ${f.bytes}B errorOverlay=${f.hasErrorOverlay} geom=${JSON.stringify(f.geometry)}`}`));
    if (r.screenshot) {
      console.log("screenshot:", r.screenshot, fs.statSync(r.screenshot).size, "bytes");
      console.log("navbar strip :", JSON.stringify(r.navStrip));
      console.log("footer strip :", JSON.stringify(r.footerStrip));
    }
    console.log("\nSAFETY: wrote nothing to :3000; no restart/kill issued.");
  })().catch(e => { console.error("ERR", e.message); process.exit(1); });
}
