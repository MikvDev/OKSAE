// Precise footer + navbar geometry, computed styles, and a search for brand-green elements.
const { startServer, stopServer, get, portInUse, pidsOnPort } = require("./page.js");
const { evaluate } = require("./cdpws.js");

const PORT = 3111;
(async () => {
  let s;
  try {
    s = await startServer({ mode: "start", port: PORT });
    if (!s.up) throw new Error("server did not start");
    console.log("server:", s.url);
    const info = await evaluate({
      url: s.url, port: 9401,
      waitFor: `document.querySelectorAll('div[role="img"]').length`,
      expression: `(() => {
        const res = [];
        document.querySelectorAll('div[role="img"]').forEach(d => {
          const r = d.getBoundingClientRect();
          const c = d.querySelector('circle');
          const p = [...d.querySelectorAll('path')][0];
          const wrap = d.parentElement;
          res.push({
            inFooter: !!d.closest('footer'),
            x: +r.x.toFixed(1), y: +(r.y + window.scrollY).toFixed(1),
            w: +r.width.toFixed(1), h: +r.height.toFixed(1),
            stroke: c ? c.getAttribute('stroke') : null,
            pathFill: p ? p.getAttribute('fill') : null,
            computedColor: getComputedStyle(d).color,
            wrapTag: wrap ? wrap.tagName : null,
            wrapClass: wrap ? String(wrap.className) : null,
          });
        });
        // every footer element whose color/fill/stroke is brand green or sage
        const greens = [];
        document.querySelectorAll('footer *').forEach(e => {
          const cs = getComputedStyle(e);
          const blob = [cs.color, cs.backgroundColor, cs.fill, cs.stroke].join(' ');
          if (/125, 138, 80|164, 170, 145/i.test(blob)) {
            const r = e.getBoundingClientRect();
            greens.push({ tag: e.tagName, cls: String(e.className || '').slice(0, 70),
              color: cs.color, fill: cs.fill, stroke: cs.stroke,
              x: Math.round(r.x), y: Math.round(r.y + window.scrollY),
              w: Math.round(r.width), h: Math.round(r.height) });
          }
        });
        return { res, docH: document.documentElement.scrollHeight, winH: window.innerHeight, greens,
                 footerRect: (() => { const f = document.querySelector('footer'); if (!f) return null;
                   const r = f.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + window.scrollY), w: Math.round(r.width), h: Math.round(r.height) }; })() };
      })()`, settleMs: 2500,
    });
    console.log(JSON.stringify(info, null, 2));
  } finally {
    stopServer(s);
    await new Promise(r => setTimeout(r, 1200));
    console.log("cleanup: 3111 free =", !portInUse(PORT), "leftover =", JSON.stringify(pidsOnPort(PORT)));
  }
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
