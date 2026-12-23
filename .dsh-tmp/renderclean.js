// Clean render: exact viewBox, tight square, transparent bg, no page chrome.
const fs = require("fs");
const c = fs.readFileSync(process.argv[2], "utf8");
const tree = c.match(/const TREE =\s*"([^"]+)"/s)[1];
const color = (c.match(/color = "([^"]+)"/) || [, "#7d8a50"])[1];
// viewBox 0 0 1932 1932 with the circle at 966,966 r=792 stroke 67 -> extent 966+/-825.5
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="1040" viewBox="120 120 1692 1692">
<circle cx="966" cy="966" r="792" fill="none" stroke="${color}" stroke-width="67"/>
<path d="${tree}" fill="${color}" fill-rule="evenodd"/>
</svg>`;
fs.writeFileSync(process.argv[3], svg);
console.log("wrote", process.argv[3], svg.length, "bytes");
