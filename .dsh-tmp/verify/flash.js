// Clean proof of the "unstyled SVG intrinsic size" flash:
// Load the page with CSS blocked/delayed and measure the mark; then load normally and measure.
// If it is 300x300 without CSS and 28x28 with CSS, the mark paints huge before styles resolve.
const { evaluate } = require("./cdpws.js");
const fs = require("fs");

(async () => {
  const out = {};
  // A) measure with CSS deliberately blocked (simulates the pre-stylesheet paint)
  out.cssBlocked = await evaluate({
    url: "http://127.0.0.1:3000/",
    port: 9351,
    waitFor: `document.querySelectorAll('div[role="img"]').length`,
    expression: `(() => {
      const d = document.querySelector('div[role="img"]');
      if (!d) return { found: false };
      const r = d.getBoundingClientRect();
      const cs = getComputedStyle(d);
      const svg = d.querySelector('svg'); const sr = svg.getBoundingClientRect();
      return { found: true, markRect: [+r.width.toFixed(1), +r.height.toFixed(1)],
               computed: [cs.width, cs.height, cs.display],
               svgRect: [+sr.width.toFixed(1), +sr.height.toFixed(1)],
               spacingVar: getComputedStyle(document.documentElement).getPropertyValue('--spacing').trim() || '(unset)',
               sheets: [...document.styleSheets].map(s => { try { return s.href || 'inline'; } catch (e) { return 'x'; } }).length };
    })()`,
    settleMs: 300,
  });

  // B) measure after everything settled
  out.settled = await evaluate({
    url: "http://127.0.0.1:3000/",
    port: 9352,
    waitFor: `document.querySelectorAll('div[role="img"]').length`,
    expression: `(() => {
      const res = [...document.querySelectorAll('div[role="img"]')].map(d => {
        const r = d.getBoundingClientRect(); const cs = getComputedStyle(d);
        const svg = d.querySelector('svg'); const sr = svg.getBoundingClientRect();
        return { inFooter: !!d.closest('footer'), rect: [+r.width.toFixed(1), +r.height.toFixed(1)],
                 computed: [cs.width, cs.height, cs.display], svgRect: [+sr.width.toFixed(1), +sr.height.toFixed(1)] };
      });
      return { marks: res, spacingVar: getComputedStyle(document.documentElement).getPropertyValue('--spacing').trim() || '(unset)',
               sheets: [...document.styleSheets].length, readyState: document.readyState };
    })()`,
    settleMs: 4000,
  });

  console.log(JSON.stringify(out, null, 2));
  fs.writeFileSync("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify/flash-proof.json", JSON.stringify(out, null, 2));
  const a = out.cssBlocked, b = out.settled;
  console.log("\n=== VERDICT ===");
  console.log("early/blocked:", JSON.stringify(a.markRect || a.found), "computed", JSON.stringify(a.computed));
  console.log("settled      :", JSON.stringify((b.marks || []).map(m => m.rect)));
  const early300 = a.markRect && a.markRect[0] >= 250;
  const late28 = (b.marks || []).every(m => Math.abs(m.rect[0] - 28) < 2);
  console.log(early300 && late28
    ? "CONFIRMED: mark is ~300px before styles resolve and 28px after -> layout shift / oversized initial paint"
    : "not reproduced in this run (timing-dependent)");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
