// Build the SVG from a parametric model, render it with Edge, and measure IoU
// against the source alpha silhouette. Iterate on parameters.
//
// Model (all coords in 2048 space, center C=(1023.5,1023.5)):
//  1. outer annulus: circle r=875 minus circle r=805  (ring, 70 thick)
//  2. center disc:   circle r=70
//  3. spindle:       vertical rounded bar  width 102 -> x 973..1074, spanning
//                    from the disc outward to both ends (y ~308..1496)
//  4. lobes:         8 rounded teardrops pointing inward from the ring
//  5. arms:          thickened diagonal connectors
//
// Rather than guess, we FIT: render each candidate and compute IoU.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const DIR = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/logo";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// ---------- source silhouette ----------
const src = loadPNG("C:/Users/ResTIC55/Downloads/Gemini_Generated_Image_cf16a2d3992ee541.png");
const SW = 2048, SH = 2048, SCH = src.ch, SST = src.stride, SO = src.out;
const srcMask = new Uint8Array(SW * SH);
for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) srcMask[y * SW + x] = SO[y * SST + x * SCH + 3] >= 128 ? 1 : 0;

// ---------- render an SVG via Edge and read the PNG back ----------
function renderSVG(svgText, W, H, tag) {
  const svgPath = path.join(DIR, `render-${tag}.svg`);
  const pngPath = path.join(DIR, `render-${tag}.png`);
  fs.writeFileSync(svgPath, svgText);
  const udd = path.join(DIR, `udd-${tag}`);
  try { fs.rmSync(pngPath); } catch {}
  execFileSync(EDGE, [
    "--headless=new", "--no-sandbox", `--user-data-dir=${udd}`, "--disable-gpu",
    `--screenshot=${pngPath}`, `--window-size=${W},${H}`,
    "--default-background-color=00000000",
    "file:///" + svgPath.replace(/\\/g, "/")
  ], { stdio: "ignore", timeout: 120000 });
  if (!fs.existsSync(pngPath)) throw new Error("render failed: " + tag);
  return loadPNG(pngPath);
}

// ---------- IoU ----------
function iou(rendered) {
  const { W, H, ch, stride, out } = rendered;
  const N = Math.min(W, H, SW, SH);
  let inter = 0, uni = 0, rArea = 0, sArea = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const a = srcMask[y * SW + x];
      const b = out[y * stride + x * ch + 3] >= 128 ? 1 : 0;
      if (a) { sArea++; if (b) inter++; }
      if (b) { rArea++; if (a) inter++; }
      if (a || b) uni++;
    }
  }
  return { iou: inter / uni, inter, union: uni, srcArea: sArea, rendArea: rArea };
}

// ---------- the model ----------
const C = 1023.5;
// params
const P = {
  ringOuter: 875, ringInner: 805,
  discR: 70,
  spindleW: 102, spindleTop: 308, spindleBot: 1496,
  // 8 lobes: teardrop pointing inward, tip at inner radius, base merged into ring
  lobeTip: 700, lobeHalfAngle: 13,
  // 4 diagonal spokes at 45,135,225,315 with thickness
  spokeW: 150, spokeEnd: 745,
};

function sector(cx, cy, r0, r1, a0, a1) {
  const p = (r, a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [x0, y0] = p(r0, a0), [x1, y1] = p(r1, a0), [x2, y2] = p(r1, a1), [x3, y3] = p(r0, a1);
  const laf = a1 - a0 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)} L${x1.toFixed(2)},${y1.toFixed(2)} A${r1},${r1} 0 ${laf} 1 ${x2.toFixed(2)},${y2.toFixed(2)} L${x3.toFixed(2)},${y3.toFixed(2)} A${r0},${r0} 0 ${laf} 0 ${x0.toFixed(2)},${y0.toFixed(2)} Z`;
}

function buildSVG(p) {
  const parts = [];
  // ring (annulus via evenodd)
  parts.push(`<path fill-rule="evenodd" d="M${C - p.ringOuter},${C} a${p.ringOuter},${p.ringOuter} 0 1,0 ${p.ringOuter * 2},0 a${p.ringOuter},${p.ringOuter} 0 1,0 ${-p.ringOuter * 2},0 Z M${C - p.ringInner},${C} a${p.ringInner},${p.ringInner} 0 1,1 ${p.ringInner * 2},0 a${p.ringInner},${p.ringInner} 0 1,1 ${-p.ringInner * 2},0 Z"/>`);
  // center disc
  parts.push(`<circle cx="${C}" cy="${C}" r="${p.discR}"/>`);
  // 8 inward lobes + 4 diagonal spokes
  const els = [];
  for (let i = 0; i < 8; i++) {
    const mid = i * 45;
    const a0 = mid - p.lobeHalfAngle, a1 = mid + p.lobeHalfAngle;
    els.push(sector(C, C, p.lobeTip, p.ringInner + 5, a0, a1));
  }
  for (let i = 0; i < 4; i++) {
    const mid = 45 + i * 90;
    const a0 = mid - 12, a1 = mid + 12;
    els.push(sector(C, C, p.discR - 20, p.spokeEnd, a0, a1));
  }
  // spindle
  els.push(`<rect x="${C - p.spindleW / 2}" y="${p.spindleTop}" width="${p.spindleW}" height="${p.spindleBot - p.spindleTop}" rx="${p.spindleW / 2}"/>`);
  parts.push(`<path d="${els.join(" ")}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048"><g fill="#7c8951">${parts.map(s => s.includes("fill-rule") ? s.replace("<path", '<path fill="#7c8951"') : s).join("")}</g></svg>`;
}

const tag = process.argv[2] || "a";
const svg = buildSVG(P);
fs.writeFileSync(path.join(DIR, `cand-${tag}.svg`), svg);
const r = renderSVG(svg, 2048, 2048, tag);
const m = iou(r);
console.log("tag", tag, "IoU", m.iou.toFixed(4), "inter", m.inter, "union", m.union, "src", m.srcArea, "rend", m.rendArea);
