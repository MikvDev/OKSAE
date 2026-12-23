// Definitive: measure the LIVE DOM with the Chrome DevTools Protocol over WebSocket.
// Node 26 has a built-in WebSocket client and fetch.
const fs = require("fs");
const path = require("path");
const { execFileSync, spawn } = require("child_process");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9222;

const child = spawn(EDGE, [
  "--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileCDP"),
  `--remote-debugging-port=${PORT}`,
  "--window-size=1440,1000",
  "about:blank",
], { stdio: "ignore", detached: false });

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  let ver = null;
  for (let i = 0; i < 40; i++) {
    try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(500); }
  }
  if (!ver) { console.log("CDP not reachable"); child.kill(); return; }
  console.log("browser:", ver.Browser);

  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  let target = list.find(t => t.type === "page");
  if (!target) { console.log("no page target"); child.kill(); return; }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((res, rej) => {
    const mid = ++id; pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
  };
  await new Promise(r => (ws.onopen = r));

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:3411/" });
  await sleep(4000);

  const expr = `(() => {
    const out = {};
    out.docHeight = document.documentElement.scrollHeight;
    const svgs = [...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')];
    out.count = svgs.length;
    out.marks = svgs.map((s, i) => {
      const host = s.parentElement;
      const r = s.getBoundingClientRect();
      const hr = host.getBoundingClientRect();
      const cs = getComputedStyle(s);
      const hs = getComputedStyle(host);
      const circle = s.querySelector('circle');
      const tree = s.querySelector('path[fill-rule="evenodd"], path[fillrule="evenodd"]');
      const cr = circle ? circle.getBoundingClientRect() : null;
      const tr = tree ? tree.getBoundingClientRect() : null;
      const inFooter = !!host.closest('footer');
      return {
        i, inFooter,
        hostClass: host.className,
        hostColor: hs.color,
        svgRect: { x: Math.round(r.x), y: Math.round(r.y), w: +r.width.toFixed(2), h: +r.height.toFixed(2) },
        hostRect: { x: Math.round(hr.x), y: Math.round(hr.y), w: +hr.width.toFixed(2), h: +hr.height.toFixed(2) },
        circleRect: cr ? { w: +cr.width.toFixed(2), h: +cr.height.toFixed(2) } : null,
        treeRect: tr ? { w: +tr.width.toFixed(2), h: +tr.height.toFixed(2) } : null,
        treeFill: tree ? getComputedStyle(tree).fill : null,
        treeMask: tree ? getComputedStyle(tree).maskImage || getComputedStyle(tree).webkitMaskImage : null,
        circleStroke: circle ? getComputedStyle(circle).stroke : null,
        styleCount: s.querySelectorAll('style').length,
      };
    });
    return out;
  })()`;
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true });
  console.log(JSON.stringify(r.result.value, null, 2));

  // Also: screenshot the footer element specifically via clip.
  const fr = await send("Runtime.evaluate", { expression: `(()=>{const f=document.querySelector('footer');const r=f.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,top:r.top+scrollY};})()`, returnByValue: true });
  console.log("\nfooter rect:", JSON.stringify(fr.result.value));

  ws.close();
  child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
