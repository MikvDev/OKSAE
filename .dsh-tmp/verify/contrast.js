// Pre-computed WCAG contrast math for the new logo, independent of implementation.
// Also extracts the authoritative geometry facts from LogoAnimada.jsx for later cross-checks.
const fs = require("fs");

function srgbToLin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum([r, g, b]) { return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b); }
function ratio(a, b) { const la = lum(a), lb = lum(b); const hi = Math.max(la, lb), lo = Math.min(la, lb); return (hi + 0.05) / (lo + 0.05); }
function hex(h) { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join(""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }

const COLORS = {
  logoGreen: "#7d8a50",  // the logo's own brand color
  sage: "#a4aa91",       // --color-sage (used by current callers via text-sage)
  ivory: "#f1eee5",      // --color-ivory (page background)
  graphite: "#222722",   // --color-graphite (navbar/footer background)
  white: "#ffffff",
};
const P = hex(COLORS.logoGreen), S = hex(COLORS.sage), I = hex(COLORS.ivory), G = hex(COLORS.graphite), W = hex(COLORS.white);

const rows = [];
function row(name, fg, bg, fgName, bgName) {
  const r = ratio(fg, bg);
  // WCAG: non-text/UI graphics need >= 3.0 (SC 1.4.11); normal text >= 4.5; large text >= 3.0
  rows.push({ name, fg: fgName, bg: bgName, ratio: r, uiPass: r >= 3.0, textPass: r >= 4.5 });
}
row("logo green on ivory page", P, I, "logoGreen #7d8a50", "ivory #f1eee5");
row("logo green on graphite footer/navbar", P, G, "logoGreen #7d8a50", "graphite #222722");
row("logo green on white", P, W, "logoGreen #7d8a50", "white #ffffff");
row("sage (current caller color) on ivory", S, I, "sage #a4aa91", "ivory #f1eee5");
row("sage (current caller color) on graphite", S, G, "sage #a4aa91", "graphite #222722");
row("sage on white", S, W, "sage #a4aa91", "white #ffffff");

console.log("=== WCAG CONTRAST RATIOS (pre-computed, implementation-independent) ===");
console.log("criterion: UI/graphics >= 3.0 (SC 1.4.11), normal text >= 4.5, large text >= 3.0\n");
for (const r of rows) {
  console.log(`${r.name.padEnd(42)} fg=${r.fg.padEnd(20)} bg=${r.bg.padEnd(18)} ratio=${r.ratio.toFixed(3)}:1  UI(>=3.0)=${r.uiPass ? "PASS" : "FAIL"}  text(>=4.5)=${r.textPass ? "PASS" : "FAIL"}`);
}

console.log("\n=== KEY DECISION IMPLICATIONS ===");
const pIv = ratio(P, I), pGr = ratio(P, G), sIv = ratio(S, I), sGr = ratio(S, G);
console.log(`- logoGreen on ivory   = ${pIv.toFixed(2)}:1 -> ${pIv >= 3 ? "acceptable for graphics on the ivory page" : "TOO LOW on ivory"}`);
console.log(`- logoGreen on graphite= ${pGr.toFixed(2)}:1 -> ${pGr >= 3 ? "acceptable on graphite" : "TOO LOW on graphite"}`);
console.log(`- sage on ivory        = ${sIv.toFixed(2)}:1 -> ${sIv >= 3 ? "acceptable" : "FAILS 3.0 on ivory (sage is light; nearly invisible on ivory!)"}`);
console.log(`- sage on graphite     = ${sGr.toFixed(2)}:1 -> ${sGr >= 3 ? "acceptable" : "FAILS on graphite"}`);
console.log(`\nNOTE: ratio(logoGreen,ivory)=${pIv.toFixed(2)} and ratio(sage,ivory)=${sIv.toFixed(2)} vs ratio(sage,graphite)=${sGr.toFixed(2)}`);
console.log(`logoGreen is ${pIv > sIv ? "BETTER" : "worse"} than sage on ivory by ${Math.abs(pIv - sIv).toFixed(2)} ratio points.`);

fs.writeFileSync("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify/contrast-precomputed.json",
  JSON.stringify({ colors: COLORS, rows, key: { logoGreen_on_ivory: pIv, logoGreen_on_graphite: pGr, sage_on_ivory: sIv, sage_on_graphite: sGr } }, null, 2));
console.log("\nWROTE contrast-precomputed.json");

// ---- geometry facts from the authoritative component, for later cross-checks
const SRC = "C:/Users/ResTIC55/.dsh/attachments/v1/files/3c/3c79d47431f94922809f47da463ea9d312b18b42313de5f62adfd557189c4106/LogoAnimada.jsx";
const src = fs.readFileSync(SRC, "utf8");
const tree = (src.match(/const TREE\s*=\s*\n?\s*"([^"]+)"/) || [])[1] || "";
const nums = (tree.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const xs = [], ys = [];
for (let i = 0; i + 1 < nums.length; i += 2) { xs.push(nums[i]); ys.push(nums[i + 1]); }
console.log("\n=== AUTHORITATIVE GEOMETRY FACTS (from user's LogoAnimada.jsx) ===");
console.log(`TREE path chars=${tree.length} coordinate pairs=${xs.length}`);
console.log(`TREE bbox: x ${Math.min(...xs)}..${Math.max(...xs)}  y ${Math.min(...ys)}..${Math.max(...ys)}`);
console.log(`circle: cx=966 cy=966 r=792 strokeWidth=67 -> ring outer=${792 + 67 / 2} inner=${792 - 67 / 2}`);
const ringOuter = 792 + 67 / 2, ringOuterBox = [966 - ringOuter, 966 - ringOuter, 2 * ringOuter, 2 * ringOuter];
console.log(`ring outer bbox: ${ringOuterBox.join(" ")}  (tight viewBox candidate)`);
console.log(`full canvas 1932: dead padding around ring = ${(1932 - 2 * ringOuter).toFixed(1)}px total (${((1932 - 2 * ringOuter) / 2).toFixed(1)}px per side)`);
console.log(`=> using viewBox "0 0 1932 1932" in a fixed-size box wastes ${(100 * (1 - (2 * ringOuter / 1932) ** 2)).toFixed(1)}% of the box area`);
console.log(`as fraction: ring occupies ${(100 * 2 * ringOuter / 1932).toFixed(1)}% of the canvas linear dimension`);
const flow = (src.match(/const FLOW = \[([\s\S]*?)\n\];/) || [])[1] || "";
console.log(`FLOW subpaths = ${(flow.match(/\["/g) || []).length}`);
console.log(`@import remote font present = ${/@import url\("https:\/\/fonts\.googleapis\.com/.test(src)}`);
console.log(`prefers-reduced-motion fallback present = ${/prefers-reduced-motion/.test(src)}`);
console.log(`uses useId = ${/useId\(\)/.test(src)}`);
