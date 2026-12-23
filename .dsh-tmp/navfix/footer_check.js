// Confirm the FOOTER mark is unchanged and still 4.07:1, plus check the navbar fix's
// effect on the mark's geometry/animation. Profiles go OUTSIDE the repo (OS temp).
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9270;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

// profile OUTSIDE the repo
const udd = path.join(os.tmpdir(), "oksafe-edge-footer-" + Date.now());
const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required",
  "--user-data-dir=" + udd,
  `--remote-debugging-port=${PORT}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" });

(async () => {
  for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(500); } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const ws = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (m, p = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method: m, params: p })); });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.rej(new Error(JSON.stringify(m.error))) : q.res(m.result); } };
  await new Promise(r => (ws.onopen = r));
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:3412/" });
  await sleep(5000);

  const info = await send("Runtime.evaluate", { expression: `(()=>{
    const o={};
    const svgs=[...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')];
    o.count=svgs.length;
    o.marks=svgs.map(s=>{const r=s.getBoundingClientRect();const host=s.parentElement;
      const tree=s.querySelector('path[fill-rule="evenodd"],path[fillrule="evenodd"]');
      const cir=s.querySelector('circle');
      return {inFooter:!!s.closest('footer'), rect:[Math.round(r.width),Math.round(r.height)],
        treeFill:tree?getComputedStyle(tree).fill:null, circleStroke:cir?getComputedStyle(cir).stroke:null,
        mask:tree?getComputedStyle(tree).maskImage:null,
        w:getComputedStyle(s).width, h:getComputedStyle(s).height,
        hasChip:!!host.parentElement.querySelector('span[aria-hidden="true"].bg-graphite')};});
    o.chips=document.querySelectorAll('span[aria-hidden="true"].bg-graphite').length;
    o.reducedMotionRules=(document.documentElement.innerHTML.match(/prefers-reduced-motion/g)||[]).length;
    return o;})()`, returnByValue: true });
  console.log(JSON.stringify(info.result.value, null, 2));

  // footer mark pixel measurement
  const g = await send("Runtime.evaluate", { expression: `(()=>{const s=[...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')].find(x=>x.closest('footer'));const r=s.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height};})()`, returnByValue: true });
  const fm = g.result.value;
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: fm.x, y: fm.y, width: fm.w, height: fm.h, scale: 6 } });
  const fp = path.join(OUT, "footer_after.png");
  fs.writeFileSync(fp, Buffer.from(shot.data, "base64"));
  const im = loadPNG(fp);
  const cnt = new Map(); let green = 0;
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) { const o = y * im.stride + x * im.bpp; const c = [im.out[o], im.out[o + 1], im.out[o + 2]]; const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1); if (Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40 && Math.abs(c[2] - 0x50) < 40 && c[1] > c[2]) green++; }
  const bgE = [...cnt.entries()].map(([k, n]) => [k.split(",").map(Number), n]).filter(([c]) => !(Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40)).sort((a, b) => b[1] - a[1])[0][0];
  console.log(`\n=== FOOTER mark as shipped ===`);
  console.log(`  ink px ${green}, local background ${hex(bgE)} (lum ${lum(bgE).toFixed(4)})`);
  console.log(`  contrast(brand #7d8a50 vs bg) = ${contrast([0x7d, 0x8a, 0x50], bgE).toFixed(2)}:1`);

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
