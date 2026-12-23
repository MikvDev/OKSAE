// Analyze the user's authoritative LogoAnimada.jsx: TREE path complexity.
const fs = require("fs");
const c = fs.readFileSync(process.argv[2], "utf8");
const m = c.match(/const TREE =\s*"([^"]+)"/s);
if (!m) { console.log("TREE not found"); process.exit(1); }
const tree = m[1];
const count = (re) => (tree.match(re) || []).length;
console.log("TREE path data length:", tree.length);
console.log("  'C' cubic segments:", count(/C/g));
console.log("  'c' relative cubic:", count(/c/g));
console.log("  'M' subpath starts:", count(/M/g));
console.log("  'L' line segments:", count(/L/g));
console.log("  'Z' closepath:", count(/Z/g));
console.log("  numeric coords:", count(/-?\d+(?:\.\d+)?/g));

// viewBox / geometry facts
const vb = c.match(/viewBox="([^"]+)"/);
console.log("\nviewBox:", vb && vb[1]);
const circ = c.match(/<circle[^>]*>/);
console.log("circle:", circ && circ[0].trim());
const color = c.match(/color = "([^"]+)"/);
console.log("default color:", color && color[1]);
const sw = c.match(/strokeWidth="(\d+)"/g);
console.log("strokeWidths:", sw && sw.join(", "));
