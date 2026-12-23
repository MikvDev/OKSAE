// Dump the ACTUAL pixel content of both mark regions as a colour histogram + ASCII colour map.
// This resolves why the navbar mark shows no "core brand green" pixels.
const fs = require("fs"), path = require("path");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const { lum } = require("./inksweep.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

const png = process.argv[2] || path.join(OUT, "def-default.png");
const img = loadPNG(png);
const { W, H, bpp, stride, out } = img;
console.log("image:", W + "x" + H, "bpp=" + bpp);
const px = (x, y) => { const o = y * stride + x * bpp; return [out[o], out[o + 1], out[o + 2]]; };
const hex = (c) => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

function dumpMark(label, x0, y0, size) {
  console.log(`\n########## ${label} region (${x0},${y0}) ${size}x${size} ##########`);
  const hist = new Map();
  for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) {
    const c = px(x, y);
    const k = c.map(v => Math.round(v / 4) * 4).join(",");
    const e = hist.get(k) || { n: 0, c: k.split(",").map(Number) };
    e.n++; hist.set(k, e);
  }
  const top = [...hist.values()].sort((a, b) => b.n - a.n).slice(0, 18);
  console.log("top colours (quantised to /4):");
  for (const t of top) console.log(`  ${hex(t.c)}  n=${String(t.n).padStart(5)}  lum=${lum(...t.c).toFixed(4)}`);

  // ASCII map: G = close to brand green, D = close to graphite, g = dark, w = light, . = other
  const BRAND = [125, 138, 80], GRAPH = [34, 39, 34];
  const d = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  console.log("\nASCII map (G=brand-green-ish d<40, D=graphite-ish d<20, o=greener-than-red, .=other):");
  for (let y = y0; y < y0 + size; y++) {
    let line = "";
    for (let x = x0; x < x0 + size; x++) {
      const c = px(x, y);
      const db = d(c, BRAND), dg = d(c, GRAPH);
      let ch;
      if (db < 40) ch = "G";
      else if (dg < 20) ch = "D";
      else if (c[1] - c[0] > 8 && c[1] - c[2] > 8) ch = "o";
      else if (lum(...c) < 0.1) ch = "d";
      else if (lum(...c) > 0.5) ch = "w";
      else ch = ".";
      line += ch;
    }
    console.log("  " + line);
  }
}

const x = Number(process.argv[3] || 37), y = Number(process.argv[4] || 34), sz = Number(process.argv[5] || 28);
dumpMark(`MARK @(${x},${y})`, x, y, sz);
// also show a wider context window to see the disc vs glass
const pad = 14;
dumpMark(`CONTEXT around (${x - pad},${y - pad})`, Math.max(0, x - pad), Math.max(0, y - pad), sz + 2 * pad);
