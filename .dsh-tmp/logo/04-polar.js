// Determine the true structure: is it 8-fold symmetric in angular terms?
// Build a polar map occupancy(theta, r) and test periodicity in theta.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const img = loadPNG(SRC);
const { W, H, ch, stride, out } = img;
const TH = 128;
function B(x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 0 : (out[y * stride + x * ch + 3] >= TH ? 1 : 0); }
const CCX = 1023.5, CCY = 1023.5;

// polar occupancy: 1440 angles x 1750 radii (0.5px steps)
const NA = 1440, NR = 1750;
const S = 0.5;
const P = new Uint8Array(NA * NR);
for (let a = 0; a < NA; a++) {
  const th = a * Math.PI / 720;
  const dx = Math.cos(th), dy = Math.sin(th);
  for (let r = 0; r < NR; r++) {
    const x = Math.round(CCX + dx * r * S), y = Math.round(CCY + dy * r * S);
    P[a * NR + r] = B(x, y);
  }
}
// angular autocorrelation: for lag L angles, IoU over the whole polar map
function polarIoU(lag) {
  let inter = 0, uni = 0;
  for (let a = 0; a < NA; a++) {
    const b = (a + lag) % NA;
    for (let r = 0; r < NR; r++) {
      const p = P[a * NR + r], q = P[b * NR + r];
      if (p && q) inter++; else if (p || q) uni++;
    }
  }
  return inter / (inter + uni);
}
console.log("polar angular autocorrelation IoU (lag in deg):");
for (const d of [1, 5, 11.25, 15, 22.5, 30, 45, 60, 90, 180, 360]) {
  console.log("  lag " + d + "deg -> " + polarIoU(Math.round(d * 4)).toFixed(4));
}

// angular profile at several radii: fraction of full 360 that is inked per 5deg
console.log("\nangular ink-fraction per 5deg at selected radii:");
const radii = [50, 150, 250, 350, 450, 550, 650, 700, 725, 750, 775, 800, 830, 860, 870];
for (const R of radii) {
  const ri = Math.round(R / S);
  let s = "r=" + String(R).padStart(4) + " : ";
  for (let d = 0; d < 360; d += 5) {
    const a = Math.round(d * 4);
    let c = 0;
    for (let k = -2; k <= 2; k++) c += P[((a + k + NA) % NA) * NR + ri];
    s += (c / 5) ? "#" : ".";
  }
  console.log(s);
}
console.log("(each char = 5 deg, angle increases clockwise in image coords: 0=E,90=S,180=W,270=N)");
