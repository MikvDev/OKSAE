// Verify public/logo.svg renders as a standalone asset (two ways).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const svg = fs.readFileSync("C:/Users/ResTIC55/Documents/OKSAE/public/logo.svg", "utf8");

function render(html, name, w, h) {
  const hp = path.join(OUT, name + ".html");
  const pp = path.join(OUT, name + ".png");
  fs.writeFileSync(hp, html);
  execFileSync(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
    "--user-data-dir=" + path.join(OUT, "edgeprofileSVG2"),
    `--screenshot=${pp}`, `--window-size=${w},${h}`, "--hide-scrollbars",
    "--virtual-time-budget=4000", "file:///" + hp.replace(/\\/g, "/")], { stdio: "ignore" });
  return pp;
}

const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

// (1) inlined
const p1 = render(`<!doctype html><html><body style="margin:0;background:#f1eee5">${svg}</body></html>`, "logosvg_inline", 512, 512);
// (2) via <img> (reliable for a real standalone file)
const p2 = render(`<!doctype html><html><body style="margin:0;background:#f1eee5"><img src="file:///C:/Users/ResTIC55/Documents/OKSAE/public/logo.svg" width="512" height="512"></body></html>`, "logosvg_img", 512, 512);

for (const [label, p] of [["inlined", p1], ["<img>", p2]]) {
  const im = loadPNG(p);
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
  let n = 0, mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1;
  const cc = new Map();
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
    const c = px(x, y);
    if (Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40 && Math.abs(c[2] - 0x50) < 40 && c[1] > c[2]) {
      n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y;
      const k = c.join(","); cc.set(k, (cc.get(k) || 0) + 1);
    }
  }
  console.log(`\n${label} -> ${im.W}x${im.H}, brand px=${n}`);
  if (n) {
    console.log(`  ink bbox ${mnX},${mnY}..${mxX},${mxY} => ${mxX - mnX + 1}x${mxY - mnY + 1}`);
    console.log(`  dominant ink: ${[...cc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => hex(k.split(",").map(Number)) + "x" + v).join(" ")}`);
  }
  console.log("  ASCII:");
  for (let y = 0; y < im.H; y += 18) {
    let line = "";
    for (let x = 0; x < im.W; x += 12) {
      const c = px(x, y);
      const green = Math.abs(c[0] - 0x7d) < 55 && Math.abs(c[1] - 0x8a) < 55 && c[1] > c[2];
      line += green ? "G" : ".";
    }
    console.log("    " + line);
  }
}

// (3) served by Next at /logo.svg
const http = require("http");
http.get("http://127.0.0.1:3411/logo.svg", r => {
  let d = ""; r.on("data", c => (d += c)); r.on("end", () => {
    console.log(`\nGET /logo.svg -> ${r.statusCode} ${r.headers["content-type"]} ${d.length} bytes`);
    console.log("  identical to file:", d.trim() === svg.trim());
    console.log("  has tight viewBox:", /viewBox="140\.5 140\.5 1651 1651"/.test(d));
  });
}).on("error", e => console.log("served logo.svg fetch failed:", e.message));
