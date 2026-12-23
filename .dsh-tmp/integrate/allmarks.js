// Measure mark geometry in the REAL page by injecting a script via the Next dev-less server:
// we can't modify the app, so instead we render a same-origin iframe probe served from the
// same origin. Next serves /public files, so place the probe in public/ TEMPORARILY? No --
// write scope forbids it. Instead: use a data: URL iframe? cross-origin.
//
// Practical alternative: measure the footer mark's position by *searching the screenshot* for
// the ring shape. The ring is a 28x28 annulus of #7d8a50. Search for the exact color with a
// generous window and report ALL hits, including blended variants.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

for (const f of ["live_9000.png", "live_tall.png", "page_top.png"]) {
  const p = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/" + f;
  if (!fs.existsSync(p)) continue;
  const im = loadPNG(p);
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
  const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

  // tolerant brand matcher
  const isB = c => c[0] > 0x55 && c[0] < 0xb0 && c[1] > 0x60 && c[1] < 0xc0 && c[2] > 0x30 && c[2] < 0x90 && c[1] - c[2] > 20 && c[1] >= c[0] - 6;

  const rows = [];
  for (let y = 0; y < im.H; y++) {
    let n = 0, mnX = 1e9, mxX = -1;
    for (let x = 0; x < im.W; x++) { const c = px(x, y); if (isB(c)) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; } }
    if (n > 2) rows.push({ y, n, mnX, mxX });
  }
  // cluster rows
  const cl = []; let cur = null;
  for (const r of rows) { if (cur && r.y - cur.end <= 20) { cur.end = r.y; cur.n += r.n; } else { cur = { start: r.y, end: r.y, n: r.n }; cl.push(cur); } }
  console.log(`\n=== ${f} (${im.W}x${im.H}) tolerant-brand clusters ===`);
  for (const c of cl) {
    let mnX = 1e9, mxX = -1, cnt = 0; const cc = new Map();
    for (let y = c.start; y <= c.end; y++) for (let x = 0; x < im.W; x++) { const p2 = px(x, y); if (isB(p2)) { cnt++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; const k = p2.join(","); cc.set(k, (cc.get(k) || 0) + 1); } }
    const top = [...cc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => hex(k.split(",").map(Number)) + "x" + n);
    console.log(`  y ${c.start}..${c.end} (h=${c.end - c.start + 1}) x ${mnX}..${mxX} (w=${mxX - mnX + 1}) px=${cnt} top=${top.join(" ")}`);
  }
}
