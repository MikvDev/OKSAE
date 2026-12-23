// Pin down why the navbar mark computes to 28x28 but the footer mark computes to 300x300.
// Uses the real site CSS + the component's exact markup, measured via CDP computed styles.
const fs = require("fs"), path = require("path");
const { evaluate } = require("./cdpws.js");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const PROBE = path.join(OUT, "sizing");

function comp({ inlineStyle = true, cls = "h-7 w-7 text-sage" } = {}) {
  return `<div role="img" aria-label="OKSAE" class="${cls}"${inlineStyle ? ' style="display:inline-flex;align-items:center;gap:2.24px"' : ""}>` +
    `<svg viewBox="140.5 140.5 1651 1651" aria-hidden="true" style="width:100%;height:100%;display:block">` +
    `<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/></svg></div>`;
}

(async () => {
  fs.mkdirSync(PROBE, { recursive: true });
  const css = fs.readFileSync(path.join(OUT, "wrapper-probe", "wrap.html"), "utf8").match(/<style>([\s\S]*?)<\/style>/)[1];
  const row = (label, inner) => `<div class="r">${inner}</div><!--ROW:${label}-->`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style><style>
body{margin:0;background:#222;color:#ccc}
.r{display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid #444;min-height:50px}
</style></head><body>
${row("A navbar <a flex items-center gap-3> + h-7 w-7", `<a class="flex items-center gap-3">${comp()}<span>OKSAE</span></a>`)}
${row("B footer <div flex items-center gap-3> + h-7 w-7", `<div class="flex items-center gap-3">${comp()}<span>OKSAE</span></div>`)}
${row("C footer, NO inline display style", `<div class="flex items-center gap-3">${comp({ inlineStyle: false })}<span>OKSAE</span></div>`)}
${row("D footer <div flex items-center gap-3> + w-7 h-7", `<div class="flex items-center gap-3">${comp({ cls: "w-7 h-7 text-sage" })}<span>OKSAE</span></div>`)}
${row("E footer, inline style display:flex instead", `<div class="flex items-center gap-3"><div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage" style="display:flex;align-items:center;gap:2.24px"><svg viewBox="140.5 140.5 1651 1651" aria-hidden="true" style="width:100%;height:100%;display:block"><circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/></svg></div><span>OKSAE</span></div>`)}
</body></html>`;
  const hp = path.join(PROBE, "s.html"); fs.writeFileSync(hp, html);

  const out = await evaluate({
    url: "file:///" + hp.replace(/\\/g, "/"),
    waitFor: `document.querySelectorAll('.r div[role="img"]').length`,
    expression: `(() => {
      const res = [];
      document.querySelectorAll('.r').forEach((r, i) => {
        const d = r.querySelector('div[role="img"]');
        if (!d) return;
        const dr = d.getBoundingClientRect(), cs = getComputedStyle(d);
        const svg = d.querySelector('svg'), sr = svg.getBoundingClientRect();
        const label = (document.documentElement.innerHTML.match(/<!--ROW:([^>]*?)-->/) || [])[1] || '';
        res.push({ i, cls: d.className, inlineStyle: d.getAttribute('style'),
          display: cs.display, cssW: cs.width, cssH: cs.height,
          divRect: [+dr.width.toFixed(1), +dr.height.toFixed(1)],
          svgRect: [+sr.width.toFixed(1), +sr.height.toFixed(1)] });
      });
      return res; })()`,
  });
  console.log(JSON.stringify(out, null, 2));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
