// Design + validate the backing treatment. The mark is 28x28 inside a 64px-tall pill.
// Proposal: give the mark a circular/rounded backing of graphite at moderate alpha with a
// subtle ivory hairline, so the mark's LOCAL backdrop is always the same darkened value
// regardless of video content. Keep brand green #7d8a50 on top (brand identity preserved).
//
// Math: composite = alpha*ink + (1-alpha)*backdrop. We need contrast(brand, composite) >= 3
// for ALL backdrop luminances in [0.007, 0.855] -> worst case is the BRIGHTEST backdrop.
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
const comp = (fg, a, bg) => fg.map((v, i) => Math.round(a * v + (1 - a) * bg[i]));

const BRAND = [0x7d, 0x8a, 0x50];
const GRAPHITE = [0x22, 0x27, 0x22];
const IVORY = [0xf1, 0xee, 0xe5];
const WHITE = [255, 255, 255];

// Backdrop extremes measured on the full navbar band.
const BG_BRIGHT = [0xf1, 0xee, 0xe5];   // lum 0.855
const BG_DARK = [0x13, 0x14, 0x0b];     // lum 0.007

console.log("=== candidate backing: graphite chip at alpha a, brand green ink on top ===");
console.log("local backdrop after compositing = a*GRAPHITE + (1-a)*videoPixel\n");
console.log("   alpha | backdrop@brightest -> color | contrast(brand) | backdrop@darkest -> color | contrast(brand)");
for (const a of [0.0, 0.35, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]) {
  const bB = comp(GRAPHITE, a, BG_BRIGHT);
  const bD = comp(GRAPHITE, a, BG_DARK);
  const cB = contrast(BRAND, bB);
  const cD = contrast(BRAND, bD);
  const ok = cB >= 3 && cD >= 3 ? "PASS" : "fail";
  console.log(`   ${a.toFixed(2)}  | ${hex(bB)} lum ${lum(bB).toFixed(3)} | ${cB.toFixed(2)}:1      | ${hex(bD)} lum ${lum(bD).toFixed(3)} | ${cD.toFixed(2)}:1   ${ok}`);
}

console.log("\n=== same for sage ink (in case green must stay out) ===");
for (const a of [0.5, 0.6, 0.7, 0.8, 1.0]) {
  const bB = comp(GRAPHITE, a, BG_BRIGHT);
  console.log(`   alpha ${a.toFixed(2)}  brightest-backdrop ${hex(bB)} -> sage ${contrast([0xa4,0xaa,0x91], bB).toFixed(2)}:1  brand ${contrast(BRAND, bB).toFixed(2)}:1`);
}

console.log("\n=== ALTERNATIVE: light chip (ivory) behind brand green, for comparison ===");
for (const a of [0.6, 0.7, 0.8, 0.9, 1.0]) {
  const bB = comp(IVORY, a, BG_BRIGHT);
  const bD = comp(IVORY, a, BG_DARK);
  console.log(`   alpha ${a.toFixed(2)}  brightest ${hex(bB)} lum ${lum(bB).toFixed(3)} -> brand ${contrast(BRAND, bB).toFixed(2)}:1 | darkest ${hex(bD)} lum ${lum(bD).toFixed(3)} -> brand ${contrast(BRAND, bD).toFixed(2)}:1`);
}

console.log("\n=== does a WHITE ring/halo help? (option c, evaluated as 2px ivory ring) ===");
console.log("A halo separates mark from backdrop by putting a known color adjacent to it,");
console.log("but WCAG 1.4.11 measures the graphical object against its ADJACENT background,");
console.log("so a halo technically makes the ADJACENT color the halo itself.");
for (const a of [0.7, 0.85, 1.0]) {
  const halo = comp(IVORY, a, BG_BRIGHT);
  console.log(`   halo alpha ${a.toFixed(2)} on brightest -> ${hex(halo)} (lum ${lum(halo).toFixed(3)}); brand vs halo = ${contrast(BRAND, halo).toFixed(2)}:1`);
}

console.log("\n=== CONCLUSION check: minimum achievable with a fully opaque graphite chip (a=1) ===");
console.log(`   brand #7d8a50 on solid #222722 = ${contrast(BRAND, GRAPHITE).toFixed(2)}:1  -> PASS (same as footer)`);
