// Map the lobes and diagonal arms. Produce a high-res trace of the
// medial structure: for each angle, the set of inked radial intervals.
const fs = require("fs");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const SRC = "C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png";
const img = loadPNG(SRC);
const { W, H, ch, stride, out } = img;
const TH = 128;
function B(x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 0 : (out[y * stride + x * ch + 3] >= TH ? 1 : 0); }
const CCX = 1023.5, CCY = 1023.5;

console.log("=== radial ink intervals per 10 deg ===");
for (let d = 0; d < 360; d += 10) {
  const th = d * Math.PI / 180, dx = Math.cos(th), dy = Math.sin(th);
  const runs = []; let inR = false, s = 0;
  for (let r = 0; r <= 890; r += 1) {
    const v = B(Math.round(CCX + dx * r), Math.round(CCY + dy * r));
    if (v && !inR) { inR = true; s = r; }
    if (!v && inR) { inR = false; runs.push([s, r - 1]); }
  }
  if (inR) runs.push([s, 890]);
  // merge runs separated by <=3
  const m = [];
  for (const q of runs) { if (m.length && q[0] - m[m.length - 1][1] <= 3) m[m.length - 1][1] = q[1]; else m.push([...q]); }
  const label = d === 0 ? "E" : d === 90 ? "S" : d === 180 ? "W" : d === 270 ? "N" : "";
  console.log(String(d).padStart(3) + (label ? "(" + label + ")" : "   ") + " : " + m.map(q => `[${q[0]}..${q[1]}]w${q[1] - q[0] + 1}`).join(" "));
}

// Find the exact angular positions where the ring inner edge bulges inward
// -> the 8 lobes. Measure inner-ring radius vs angle.
console.log("\n=== inner edge of outer ring (first ink at r>=760) vs angle ===");
let s1 = "", s2 = "";
for (let d = 0; d < 360; d += 5) {
  const th = d * Math.PI / 180, dx = Math.cos(th), dy = Math.sin(th);
  let f = -1;
  for (let r = 750; r <= 890; r += 0.5) if (B(Math.round(CCX + dx * r), Math.round(CCY + dy * r))) { f = r; break; }
  s1 += `${d}:${f < 0 ? "-" : f.toFixed(0)} `;
}
console.log(s1);
