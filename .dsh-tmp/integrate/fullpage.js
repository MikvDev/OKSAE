// Full-page capture (footer is below the fold) and per-mark measurement.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// Save the full self-contained DOM after hydration-free load, then render offline at full height.
const http = require("http");
function get(url) { return new Promise((res, rej) => { http.get(url, r => { let d = ""; r.on("data", c => (d += c)); r.on("end", () => res(d)); }).on("error", rej); }); }

(async () => {
  const html = await get("http://127.0.0.1:3411/");
  // Inline the stylesheet links so the offline render looks right.
  let doc = html;
  const linkRe = /<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g;
  let mm;
  const cssList = [];
  while ((mm = linkRe.exec(html)) !== null) cssList.push(mm[1]);
  console.log("stylesheets:", cssList);
  for (const href of cssList) {
    try {
      const css = await get("http://127.0.0.1:3411" + href);
      doc = doc.replace(new RegExp('<link[^>]+href="' + href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^>]*>'), "<style>" + css + "</style>");
    } catch (e) { console.log("css fail", href, e.message); }
  }
  const htmlPath = path.join(OUT, "fullpage.html");
  fs.writeFileSync(htmlPath, doc);

  const png = path.join(OUT, "fullpage.png");
  execFileSync(EDGE, [
    "--headless=new", "--no-sandbox", "--disable-gpu",
    "--user-data-dir=" + path.join(OUT, "edgeprofile3"),
    `--screenshot=${png}`, "--window-size=1440,3400", "--hide-scrollbars",
    "--virtual-time-budget=5000",
    "file:///" + htmlPath.replace(/\\/g, "/"),
  ], { stdio: "ignore" });
  console.log("wrote", png, fs.statSync(png).size, "bytes");

  const im = loadPNG(png);
  console.log("full page render:", im.W + "x" + im.H);
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
  const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

  // exact brand-green matcher
  const isBrand = c => Math.abs(c[0] - 0x7d) <= 6 && Math.abs(c[1] - 0x8a) <= 6 && Math.abs(c[2] - 0x50) <= 6;

  const hits = [];
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) if (isBrand(px(x, y))) hits.push([x, y]);
  console.log("exact #7d8a50 pixels:", hits.length);

  // cluster into components by y-gap
  const byY = new Map();
  for (const [x, y] of hits) { if (!byY.has(y)) byY.set(y, []); byY.get(y).push(x); }
  const ys = [...byY.keys()].sort((a, b) => a - b);
  const clusters = [];
  let cur = null;
  for (const y of ys) {
    if (cur && y - cur.end <= 12) cur.end = y;
    else { cur = { start: y, end: y }; clusters.push(cur); }
  }
  console.log("\n=== exact #7d8a50 clusters ===");
  clusters.forEach((c, i) => {
    let mnX = 1e9, mxX = -1, n = 0;
    for (let y = c.start; y <= c.end; y++) for (const x of byY.get(y) || []) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; }
    const midY = Math.round((c.start + c.end) / 2);
    const bg = px(720, midY);
    console.log(`  cluster ${i + 1}: y ${c.start}..${c.end} (h=${c.end - c.start + 1}), x ${mnX}..${mxX}, px=${n}`);
    console.log(`     page bg at y=${midY}: ${hex(bg)}  |  ink #7d8a50`);
  });

  const probes = [[720, 400], [720, 700], [720, im.H - 120], [720, im.H - 40]];
  console.log("\n=== background probes ===");
  for (const [x, y] of probes) console.log(`  (${x},${y}) = ${hex(px(x, y))}`);
})();
