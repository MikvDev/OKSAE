// Render the user's LogoAnimada SVG geometry standalone (no React) to verify it draws.
const fs = require("fs");
const c = fs.readFileSync(process.argv[2], "utf8");
const tree = c.match(/const TREE =\s*"([^"]+)"/s)[1];
const color = (c.match(/color = "([^"]+)"/) || [, "#7d8a50"])[1];

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 1932 1932">
<rect width="1932" height="1932" fill="#ffffff"/>
<circle cx="966" cy="966" r="792" fill="none" stroke="${color}" stroke-width="67"/>
<path d="${tree}" fill="${color}" fill-rule="evenodd"/>
</svg>`;
fs.writeFileSync(process.argv[3], svg);
console.log("wrote", process.argv[3], svg.length, "bytes");
