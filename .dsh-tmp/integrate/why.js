// Why is the footer mark not visible at y~8750? Check doc height vs capture, and
// whether the animation left the tree at opacity/dashoffset states, and the mark's own box.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// 1) Print the DOM size using a headless run that dumps the computed height to the title.
//    Simpler: use --dump-dom won't give layout. Render at several heights and see where
//    the footer content stops moving.
for (const H of [5200, 9000, 12000]) {
  const png = path.join(OUT, `h_${H}.png`);
  execFileSync(EDGE, [
    "--headless=new", "--no-sandbox", "--disable-gpu",
    "--user-data-dir=" + path.join(OUT, "edgeprofileH"),
    `--screenshot=${png}`, `--window-size=1440,${H}`, "--hide-scrollbars",
    "--virtual-time-budget=6000", "http://127.0.0.1:3411/",
  ], { stdio: "ignore" });
  const im = loadPNG(png);
  // find last row that is not the uniform bottom color
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
  let lastNon = -1;
  for (let y = im.H - 1; y >= 0; y--) {
    const c0 = px(0, y);
    let diff = false;
    for (let x = 0; x < im.W; x += 12) { const c = px(x, y); if (Math.abs(c[0] - c0[0]) > 6 || Math.abs(c[1] - c0[1]) > 6 || Math.abs(c[2] - c0[2]) > 6) { diff = true; break; } }
    if (diff) { lastNon = y; break; }
  }
  console.log(`window 1440x${H} -> last non-uniform row ${lastNon} (bottom color ${px(0, im.H - 1).join(",")})`);
}

// 2) Dump the footer fragment from the served HTML to see the mark's exact markup/position.
const http = require("http");
function get(u) { return new Promise((res, rej) => { http.get(u, r => { let d = ""; r.on("data", c => (d += c)); r.on("end", () => res(d)); }).on("error", rej); }); }
(async () => {
  const html = await get("http://127.0.0.1:3411/");
  const f = html.indexOf("<footer");
  const frag = html.slice(f, f + 1400);
  console.log("\n=== footer fragment (first 1200 chars) ===\n" + frag.slice(0, 1200).replace(/></g, ">\n<"));
})();
