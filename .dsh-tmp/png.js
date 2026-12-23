// Decode PNG (pure Node, zlib) and report ink distribution / coarse ASCII rendering.
const fs = require("fs");
const zlib = require("zlib");

function readPNG(file) {
  const buf = fs.readFileSync(file);
  let pos = 8;
  let width, height, bitDepth, colorType;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 0 ? 1 : 4;
  const bpp = channels * (bitDepth / 8);
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const ft = raw[rp++];
    const line = raw.subarray(rp, rp + stride);
    rp += stride;
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (ft === 1) v += a;
      else if (ft === 2) v += b;
      else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 0xff;
    }
  }
  return { width, height, channels, bpp, data: out };
}

const img = readPNG(process.argv[2]);
const { width, height, channels, bpp, data } = img;
console.log(`size ${width}x${height} channels=${channels}`);

// darkness map
const dark = (x, y) => {
  const o = y * width * bpp + x * bpp;
  const r = data[o], g = data[o + 1], b = data[o + 2];
  return (255 - Math.min(r, g, b)) / 255;
};

let inkPixels = 0, total = width * height;
let xmin = width, xmax = -1, ymin = height, ymax = -1;
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  if (dark(x, y) > 0.35) {
    inkPixels++;
    if (x < xmin) xmin = x; if (x > xmax) xmax = x;
    if (y < ymin) ymin = y; if (y > ymax) ymax = y;
  }
}
console.log(`ink pixels ${inkPixels} / ${total} = ${(inkPixels/total*100).toFixed(2)}%`);
console.log(`ink bbox x ${xmin}..${xmax} (w ${xmax-xmin+1})  y ${ymin}..${ymax} (h ${ymax-ymin+1})`);
console.log(`fill ratio of bbox: ${(inkPixels/((xmax-xmin+1)*(ymax-ymin+1))*100).toFixed(2)}%`);

// ink per row-band (32 bands) and column-band
const NB = 32;
const rowInk = new Array(NB).fill(0), colInk = new Array(NB).fill(0);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  if (dark(x, y) > 0.35) {
    rowInk[Math.min(NB-1, Math.floor(y / height * NB))]++;
    colInk[Math.min(NB-1, Math.floor(x / width * NB))]++;
  }
}
const bar = (v, max) => "#".repeat(Math.round(v / (max || 1) * 60));
const rmax = Math.max(...rowInk), cmax = Math.max(...colInk);
console.log("\nrow ink (top -> bottom):");
rowInk.forEach((v, i) => console.log(`  y${String(Math.round(i*height/NB)).padStart(3)} ${bar(v, rmax)} ${v}`));
console.log("\ncol ink (left -> right):");
colInk.forEach((v, i) => console.log(`  x${String(Math.round(i*width/NB)).padStart(3)} ${bar(v, cmax)} ${v}`));

// ASCII art
const W = 70, H = 35;
console.log("\nASCII (ink density):");
const ramp = " .:-=+*#%@";
for (let ry = 0; ry < H; ry++) {
  let line = "";
  for (let rx = 0; rx < W; rx++) {
    let s = 0, n = 0;
    const x0 = Math.floor(rx * width / W), x1 = Math.floor((rx+1) * width / W);
    const y0 = Math.floor(ry * height / H), y1 = Math.floor((ry+1) * height / H);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += dark(x, y); n++; }
    const v = n ? s / n : 0;
    line += v < 0.04 ? " " : ramp[Math.min(9, Math.max(1, Math.round(v * 9 / 0.5)))];
  }
  console.log("|" + line + "|");
}
