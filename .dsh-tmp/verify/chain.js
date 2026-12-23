// DECISIVE: on the LIVE page, walk the footer mark's ancestor chain and report computed styles,
// so we can see exactly which ancestor (or which ancestor's CSS) collapses/expands it.
const { evaluate } = require("./cdpws.js");

const expr = `(() => {
  const marks = [...document.querySelectorAll('div[role="img"]')];
  return marks.map((d, i) => {
    const chain = [];
    let el = d;
    while (el && chain.length < 10) {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      chain.push({
        tag: el.tagName,
        cls: (typeof el.className === 'string' ? el.className : '').slice(0, 90),
        display: cs.display,
        w: cs.width, h: cs.height,
        flexBasis: cs.flexBasis, flexGrow: cs.flexGrow, flexShrink: cs.flexShrink,
        alignSelf: cs.alignSelf, alignItems: cs.alignItems, flexDirection: cs.flexDirection,
        rect: [+r.width.toFixed(1), +r.height.toFixed(1)],
        position: cs.position,
      });
      el = el.parentElement;
    }
    const svg = d.querySelector('svg');
    const scs = svg ? getComputedStyle(svg) : null;
    return {
      i, ariaLabel: d.getAttribute('aria-label'),
      inFooter: !!d.closest('footer'),
      inlineStyle: d.getAttribute('style'),
      markDisplay: getComputedStyle(d).display,
      markWH: [getComputedStyle(d).width, getComputedStyle(d).height],
      svgWH: scs ? [scs.width, scs.height] : null,
      svgAttrs: svg ? { w: svg.getAttribute('width'), h: svg.getAttribute('height') } : null,
      chain,
    };
  });
})()`;

evaluate({ url: "http://127.0.0.1:3000/", waitFor: `document.querySelectorAll('div[role="img"]').length`, expression: expr, settleMs: 1500 })
  .then(r => {
    const fs = require("fs");
    fs.writeFileSync("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify/live-chain.json", JSON.stringify(r, null, 2));
    for (const m of r) {
      console.log(`\n=========== MARK ${m.i} inFooter=${m.inFooter} aria-label=${m.ariaLabel} ===========`);
      console.log(`inline style: ${m.inlineStyle}`);
      console.log(`computed display=${m.markDisplay} w/h=${m.markWH.join(" x ")}  svg w/h=${m.svgWH ? m.svgWH.join(" x ") : "n/a"}  svg attrs=${JSON.stringify(m.svgAttrs)}`);
      console.log("ancestor chain:");
      for (const c of m.chain) {
        console.log(`  <${c.tag}> display=${c.display.padEnd(12)} w=${c.w.padEnd(9)} h=${c.h.padEnd(9)} rect=${c.rect.join("x")} flex=${c.flexGrow}/${c.flexShrink}/${c.flexBasis} alignSelf=${c.alignSelf} cls="${c.cls}"`);
      }
    }
  })
  .catch(e => { console.error("ERR", e.message); process.exit(1); });
