// Measure the logo mark size over TIME to detect a layout shift / flash of unstyled SVG.
// Samples the mark's bounding box repeatedly from the earliest possible moment.
const { evaluate } = require("./cdpws.js");

const expr = `(async () => {
  const samples = [];
  const t0 = performance.now();
  for (let i = 0; i < 60; i++) {
    const d = document.querySelector('div[role="img"]');
    const s = { t: Math.round(performance.now() - t0), readyState: document.readyState, n: document.querySelectorAll('div[role="img"]').length };
    if (d) {
      const r = d.getBoundingClientRect();
      const cs = getComputedStyle(d);
      s.w = +r.width.toFixed(1); s.h = +r.height.toFixed(1);
      s.cw = cs.width; s.display = cs.display;
      // is the utility class actually resolving?
      s.h7 = getComputedStyle(document.documentElement).getPropertyValue('--spacing').trim();
      const sheets = [...document.styleSheets].map(x => { try { return x.href || 'inline'; } catch(e){ return 'x'; } });
      s.sheets = sheets.length;
      s.cssLoaded = sheets.some(h => h && h.includes('.css'));
    }
    samples.push(s);
    await new Promise(r => setTimeout(r, 50));
  }
  return samples;
})()`;

evaluate({ url: "http://127.0.0.1:3000/", expression: expr, settleMs: 0 })
  .then(s => {
    const fs = require("fs");
    fs.writeFileSync("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify/logo-timing.json", JSON.stringify(s, null, 2));
    console.log("t(ms) | readyState | marks | w x h | css.width | display | --spacing | cssSheets");
    let prev = null;
    for (const x of s) {
      const key = `${x.w}x${x.h}|${x.display}|${x.cw}`;
      if (key !== prev) { console.log(`${String(x.t).padStart(5)} | ${(x.readyState||'').padEnd(10)} | ${x.n} | ${x.w}x${x.h} | ${x.cw} | ${x.display} | ${x.h7||'(unset)'} | ${x.sheets}${x.cssLoaded?" (css)":""}`); prev = key; }
    }
    console.log("\nfull distinct states observed:", new Set(s.map(x=>`${x.w}x${x.h}/${x.display}`)).size);
    console.log("states:", [...new Set(s.map(x=>`w=${x.w} h=${x.h} display=${x.display} css=${x.cw}`))].join("\n         "));
  })
  .catch(e => { console.error("ERR", e.message); process.exit(1); });
