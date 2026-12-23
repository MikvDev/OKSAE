// Verify BrandMark sizing: reproduce the exact DOM shape BrandMark emits
// (div.h-7.w-7 > svg width:100% height:100%) inside a real page and measure
// the rendered ink box. Catches "mark collapses to 0px" or "mark overflows".
import { loadPNG } from "./pngload.js";
import fs from "fs";

const REPO = "C:/Users/ResTIC55/Documents/OKSAE";
const tree = fs.readFileSync(`${REPO}/src/components/ui/LogoAnimada.jsx`, "utf8")
  .match(/const TREE =\s*"([^"]+)"/s)[1];

// Tailwind h-7 w-7 = 1.75rem = 28px at 16px root
const html = `<!doctype html><html><head><style>
  html,body{margin:0;padding:0;background:#f1eee5}
  .box{width:28px;height:28px;display:inline-block;background:#ff00ff}
  .bar{display:inline-flex;align-items:center;gap:${28 * 0.08}px}
  svg{width:100%;height:100%;display:block}
</style></head><body>
<div id="wrap" class="bar box" style="background:transparent">
  <svg viewBox="140.5 140.5 1651 1651" aria-hidden="true">
    <circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>
    <path d="${tree}" fill="#7d8a50" fill-rule="evenodd"/>
  </svg>
</div>
</body></html>`;
fs.writeFileSync("sizecheck.html", html);

// Page also prints the measured geometry so we can read exact numbers.
const probe = `<!doctype html><html><head><style>
  html,body{margin:0;padding:0;background:#fff}
  .box{width:28px;height:28px;display:inline-block}
  .bar{display:inline-flex;align-items:center;gap:2.24px}
  svg{width:100%;height:100%;display:block}
</style></head><body>
<div id="w" class="bar box">
  <svg id="s" viewBox="140.5 140.5 1651 1651">
    <circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>
    <path d="${tree}" fill="#7d8a50" fill-rule="evenodd"/>
  </svg>
</div>
<pre id="out" style="font:14px monospace"></pre>
<script>
  const w = document.getElementById('w').getBoundingClientRect();
  const s = document.getElementById('s').getBoundingClientRect();
  document.getElementById('out').textContent = 'WRAP ' + JSON.stringify({w:w.width,h:w.height}) +
    '\\nSVG ' + JSON.stringify({w:s.width,h:s.height});
</script></body></html>`;
fs.writeFileSync("sizeprobe.html", probe);
console.log("wrote sizecheck.html and sizeprobe.html");
