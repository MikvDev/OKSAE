// Lead's independent ground truth: derive the mark's structure from the source PNG
// alpha, expressed in polar coordinates, to understand ring/fin geometry.
const { loadPNG } = require("./pngload.js");
const { W, H, bpp, stride, out } = loadPNG(process.argv[2]);
const alpha = (x, y) => out[y * stride + x * bpp + 3];

let xmin = W, xmax = -1, ymin = H, ymax = -1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha(x, y) > 40) {
  if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y;
}
const cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2;
const rad = (xmax - xmin + 1) / 2;
console.log(`content bbox x${xmin}..${xmax} y${ymin}..${ymax}`);
console.log(`center (${cx.toFixed(1)}, ${cy.toFixed(1)})  radius ${rad.toFixed(1)}`);

// Radial profile: for each angle, min and max radius with ink -> shows ring + fins.
const NA = 720;
const minR = new Float64Array(NA).fill(NaN), maxR = new Float64Array(NA).fill(NaN);
const cov = new Float64Array(NA);
const STEPS = Math.ceil(rad) + 2;
for (let a = 0; a < NA; a++) {
  const th = (a / NA) * Math.PI * 2;
  const dx = Math.cos(th), dy = Math.sin(th);
  let lo = NaN, hi = NaN, cnt = 0;
  for (let r = 0; r <= STEPS; r++) {
    // supersample 3x across the pixel
    let on = false;
    for (let s = -1; s <= 1; s++) {
      const rr = r + s * 0.3;
      const px = Math.round(cx + dx * rr), py = Math.round(cy + dy * rr);
      if (px >= 0 && px < W && py >= 0 && py < H && alpha(px, py) > 128) { on = true; break; }
    }
    if (on) { if (isNaN(lo)) lo = r; hi = r; cnt++; }
  }
  minR[a] = lo; maxR[a] = hi; cov[a] = cnt;
}

// summarize: coverage as function of normalized radius
const NB = 20;
const hist = new Float64Array(NB);
for (let a = 0; a < NA; a++) {
  for (let r = 0; r <= STEPS; r++) {
    const th = (a / NA) * Math.PI * 2;
    const px = Math.round(cx + Math.cos(th) * r), py = Math.round(cy + Math.sin(th) * r);
    if (px >= 0 && px < W && py >= 0 && py < H && alpha(px, py) > 128) {
      hist[Math.min(NB - 1, Math.floor(r / STEPS * NB))]++;
    }
  }
}
console.log("\nink coverage vs radius (0=center .. 1=outer edge):");
hist.forEach((v, i) => {
  const frac = i / NB;
  console.log(`  r=${frac.toFixed(2)} ${"#".repeat(Math.round(v / Math.max(...hist) * 50))} ${v}`);
});

// angular symmetry check: correlate coverage at angle a with a+45deg
function corrAt(shift) {
  let n = 0, sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
  for (let a = 0; a < NA; a++) {
    const b = (a + Math.round(shift / 360 * NA)) % NA;
    const x = cov[a], y = cov[b];
    n++; sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y;
  }
  return (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
}
console.log("\nangular self-correlation of radial ink coverage:");
for (const d of [0, 15, 30, 45, 60, 90, 180]) {
  console.log(`  shift ${String(d).padStart(3)}deg : r = ${corrAt(d).toFixed(3)}`);
}

// where are the "gaps" (angles with least ink) -> the 8 link positions
const win = 9;
console.log("\ncoverage by angle (peaks = link arms, troughs = gaps):");
let line = "";
for (let a = 0; a < NA; a += 5) {
  line += cov[a] > 12 ? "#" : cov[a] > 6 ? "+" : cov[a] > 2 ? "." : " ";
}
console.log("  " + line);
console.log(`  (each char = ${(5 / NA * 360).toFixed(1)} deg, 0deg = +x axis/east)`);
