// Precise cross sections for primitive fitting.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const img = loadPNG(SRC);
const { W, H, ch, stride, out } = img;
const TH = 128;
function B(x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 0 : (out[y * stride + x * ch + 3] >= TH ? 1 : 0); }
const CCX = 1023.5, CCY = 1023.5;
const R = (x, y) => Math.hypot(x - CCX, y - CCY);
const ANG = (x, y) => { let a = Math.atan2(y - CCY, x - CCX) * 180 / Math.PI; return a < 0 ? a + 360 : a; };

// Ring: outer and inner radius measured along rays, taking the OUTERMOST contiguous band
console.log("=== OUTER RING: radial band along rays (only counting r>700 ink) ===");
let ringOut = [], ringIn = [];
for (let d = 0; d < 360; d += 3) {
  const th = d * Math.PI / 180, dx = Math.cos(th), dy = Math.sin(th);
  let first = -1, last = -1;
  for (let r = 700; r <= 900; r += 0.5) {
    if (B(Math.round(CCX + dx * r), Math.round(CCY + dy * r))) { if (first < 0) first = r; last = r; }
  }
  if (first > 0) { ringIn.push(first); ringOut.push(last); }
  else { ringIn.push(NaN); ringOut.push(NaN); }
}
const valid = ringOut.filter(v => !isNaN(v));
console.log("ring outer  r: min", Math.min(...valid), "max", Math.max(...valid));
const vi = ringIn.filter(v => !isNaN(v));
console.log("ring inner  r: min", Math.min(...vi), "max", Math.max(...vi));
console.log("count of rays with NO ring ink (gap):", ringOut.filter(v => isNaN(v)).length, "/360");

// Spindle: vertical column extent per row in central band
console.log("\n=== SPINDLE: for rows near center, the run containing x=1023 ===");
for (let y = 400; y <= 1650; y += 50) {
  let l = -1, r = -1;
  for (let x = 800; x <= 1248; x++) if (B(x, y)) { if (l < 0) l = x; }
  // find contiguous run containing 1023
  if (B(1023, y)) {
    l = 1023; while (l > 700 && B(l - 1, y)) l--;
    r = 1023; while (r < 1348 && B(r + 1, y)) r++;
  } else {
    // nearest run
    let bestd = 1e9;
    for (let x = 800; x <= 1248; x++) {
      if (B(x, y) && !B(x - 1, y)) {
        let rr = x; while (rr < 1348 && B(rr + 1, y)) rr++;
        const d = Math.abs((x + rr) / 2 - 1023);
        if (d < bestd) { bestd = d; l = x; r = rr; }
      }
    }
  }
  console.log(`y=${String(y).padStart(4)} run=[${l},${r}] width=${r - l + 1}  centerX=${((l + r) / 2).toFixed(1)}`);
}

// Diagonal buttress: measure ink width along the 45-deg diagonals
console.log("\n=== widths along horizontal line y=1023 (center row) ===");
{
  const y = 1024; const runs = []; let inR = false, s = 0;
  for (let x = 149; x <= 1898; x++) { if (B(x, y) && !inR) { inR = true; s = x; } if (!B(x, y) && inR) { inR = false; runs.push([s, x - 1]); } }
  if (inR) runs.push([s, 1898]);
  console.log(JSON.stringify(runs));
}
console.log("\n=== widths along vertical line x=1023 ===");
{
  const x = 1024; const runs = []; let inR = false, s = 0;
  for (let y = 149; y <= 1898; y++) { if (B(x, y) && !inR) { inR = true; s = y; } if (!B(x, y) && inR) { inR = false; runs.push([s, y - 1]); } }
  if (inR) runs.push([s, 1898]);
  console.log(JSON.stringify(runs));
}

// Radial band histogram: for each radius, angular coverage fraction in 5-deg bins
console.log("\n=== radial gap analysis: which radii are ~fully covered ===");
for (let r = 0; r <= 900; r += 10) {
  let c = 0, n = 0;
  for (let d = 0; d < 360; d += 2) {
    const th = d * Math.PI / 180;
    c += B(Math.round(CCX + Math.cos(th) * r), Math.round(CCY + Math.sin(th) * r)); n++;
  }
  const f = c / n;
  if (r % 50 === 0 || f > 0.97 || f < 0.05) console.log(`r=${String(r).padStart(3)} cover=${(f * 100).toFixed(0)}%`);
}
