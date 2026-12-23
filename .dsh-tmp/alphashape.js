// Render the source PNG using ALPHA as the ink signal (transparent background).
const fs = require("fs");
const zlib = require("zlib");

function loadPNG(file) {
  const buf = fs.readFileSync(file);
  let pos = 8, W, H, bd, ct;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const t = buf.toString("ascii", pos + 4, pos + 8);
    const d = buf.subarray(pos + 8, pos + 8 + len);
    if (t === "IHDR") { W = d.readUInt32BE(0); H = d.readUInt32BE(4); bd = d[8]; ct = d[9]; }
    else if (t === "IDAT") idat.push(d);
    else if (t === "IEND") break;
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const ch = ct === 6 ? 4 : ct === 2 ? 3 : 1;
  const bpp = ch * (bd / 8), stride = W * bpp;
  const out = Buffer.alloc(H * stride);
  let rp = 0;
  for (let y = 0; y < H; y++) {
    const ft = raw[rp++];
    const line = raw.subarray(rp, rp + stride); rp += stride;
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (ft === 1) v += a; else if (ft === 2) v += b;
      else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 0xff;
    }
  }
  return { W, H, ch, bpp, stride, out };
}

const { W, H, ch, bpp, stride, out } = loadPNG(process.argv[2]);
const alpha = (x, y) => out[y * stride + x * bpp + 3];
const rgb = (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]];

let xmin = W, xmax = -1, ymin = H, ymax = -1, opaque = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (alpha(x, y) > 40) {
    opaque++;
    if (x < xmin) xmin = x; if (x > xmax) xmax = x;
    if (y < ymin) ymin = y; if (y > ymax) ymax = y;
  }
}
console.log(`image ${W}x${H} ch=${ch}`);
console.log(`opaque(alpha>40) ${opaque} = ${(opaque / (W * H) * 100).toFixed(2)}%`);
console.log(`content bbox x ${xmin}..${xmax} (w ${xmax - xmin + 1})  y ${ymin}..${ymax} (h ${ymax - ymin + 1})`);
console.log(`aspect h/w = ${((ymax - ymin + 1) / (xmax - xmin + 1)).toFixed(3)}`);

// dominant colors among opaque pixels
const tally = new Map();
for (let y = ymin; y <= ymax; y += 2) for (let x = xmin; x <= xmax; x += 2) {
  if (alpha(x, y) > 128) {
    const [r, g, b] = rgb(x, y);
    const k = `${r >> 4},${g >> 4},${b >> 4}`;
    tally.set(k, (tally.get(k) || 0) + 1);
  }
}
const top = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
console.log("\ntop color clusters (16-step buckets, of 255):");
for (const [k, v] of top) {
  const [r, g, b] = k.split(",").map(Number).map((n) => n * 16 + 8);
  console.log(`  rgb(${r},${g},${b})  #${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}  ${v} px`);
}

// ASCII of the alpha silhouette, cropped to content
const W2 = 76, H2 = 40;
const ramp = " .:-=+*#%@";
console.log("\nAlpha silhouette (cropped to content):");
for (let ry = 0; ry < H2; ry++) {
  let line = "";
  for (let rx = 0; rx < W2; rx++) {
    let s = 0, n = 0;
    const x0 = xmin + Math.floor(rx * (xmax - xmin + 1) / W2), x1 = xmin + Math.floor((rx + 1) * (xmax - xmin + 1) / W2);
    const y0 = ymin + Math.floor(ry * (ymax - ymin + 1) / H2), y1 = ymin + Math.floor((ry + 1) * (ymax - ymin + 1) / H2);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += alpha(x, y) / 255; n++; }
    const v = n ? s / n : 0;
    line += v < 0.06 ? " " : ramp[Math.min(9, Math.max(1, Math.round(v * 9)))];
  }
  console.log("|" + line + "|");
}
