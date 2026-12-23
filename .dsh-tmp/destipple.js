// De-stipple: find connected ink clusters and report their layout, then rasterize
// a coarse occupancy map to reveal the intended glyph shape.
const fs = require("fs");
const zlib = require("zlib");

function readPNG(file) {
  const buf = fs.readFileSync(file);
  let pos = 8, width, height, bitDepth, colorType;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
  const bpp = channels * (bitDepth / 8);
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const ft = raw[rp++];
    const line = raw.subarray(rp, rp + stride); rp += stride;
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (ft === 1) v += a; else if (ft === 2) v += b;
      else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 0xff;
    }
  }
  return { width, height, channels, bpp, data: out };
}

const img = readPNG(process.argv[2]);
const { width, height, bpp, data } = img;
const dark = (x, y) => {
  const o = y * width * bpp + x * bpp;
  return (255 - Math.min(data[o], data[o + 1], data[o + 2])) / 255;
};

// Accumulate soft coverage with a generous blur radius to merge stipple dots.
const R = parseInt(process.argv[3] || "9", 10);
const field = new Float64Array(width * height);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const d = dark(x, y);
  if (d > 0.12) field[y * width + x] += d;
}
// box blur horizontally then vertically
function blur(src, w, h, r) {
  const tmp = new Float64Array(w * h), dst = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / (2 * r + 1);
      acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = acc / (2 * r + 1);
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return dst;
}
let f = blur(field, width, height, R);
f = blur(f, width, height, R);
f = blur(f, width, height, R);

let maxv = 0;
for (const v of f) if (v > maxv) maxv = v;
console.log(`blur radius ${R}, max field ${maxv.toFixed(3)}`);

const W = 78, H = 40;
const ramp = " .:-=+*#%@";
console.log("\nReconstructed glyph (smoothed stipple):");
for (let ry = 0; ry < H; ry++) {
  let line = "";
  for (let rx = 0; rx < W; rx++) {
    let s = 0, n = 0;
    const x0 = Math.floor(rx * width / W), x1 = Math.floor((rx + 1) * width / W);
    const y0 = Math.floor(ry * height / H), y1 = Math.floor((ry + 1) * height / H);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += f[y * width + x]; n++; }
    const v = n ? s / n : 0;
    const t = v / (maxv * 0.55);
    line += t < 0.10 ? " " : ramp[Math.min(9, Math.max(1, Math.round(t * 9)))];
  }
  console.log("|" + line + "|");
}

// ink centroid & extent of the smoothed field
let sx = 0, sy = 0, sw = 0, xmin = width, xmax = -1, ymin = height, ymax = -1;
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const v = f[y * width + x];
  if (v > maxv * 0.18) {
    sx += x * v; sy += y * v; sw += v;
    if (x < xmin) xmin = x; if (x > xmax) xmax = x;
    if (y < ymin) ymin = y; if (y > ymax) ymax = y;
  }
}
console.log(`\nsmoothed centroid (${(sx / sw).toFixed(0)}, ${(sy / sw).toFixed(0)}) of ${width}x${height}`);
console.log(`smoothed bbox x ${xmin}..${xmax} (w ${xmax - xmin + 1}) y ${ymin}..${ymax} (h ${ymax - ymin + 1})`);
console.log(`bbox aspect ratio h/w = ${((ymax - ymin + 1) / (xmax - xmin + 1)).toFixed(3)}`);
