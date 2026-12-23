// Footer mark: scroll it into view first, then measure real pixels.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9271;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

const udd = path.join(os.tmpdir(), "oksafe-edge-f2-" + Date.now());
const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required", "--user-data-dir=" + udd,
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
  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});'ok'`, returnByValue: true });
  // Scroll the footer mark into view so its rect is within the viewport.
  await send("Runtime.evaluate", { expression: `(()=>{const s=[...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')].find(x=>x.closest('footer'));s.scrollIntoView({block:'center'});return 'ok'})()`, returnByValue: true });
  await sleep(800);

  const g = await send("Runtime.evaluate", { expression: `(()=>{const s=[...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')].find(x=>x.closest('footer'));const r=s.getBoundingClientRect();const f=s.closest('footer').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,footerBg:getComputedStyle(s.closest('footer')).backgroundColor,inViewport:r.top>=0&&r.bottom<=innerHeight};})()`, returnByValue: true });
  const m = g.result.value;
  console.log("footer mark:", JSON.stringify(m));

  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: m.x, y: m.y, width: m.w, height: m.h, scale: 6 } });
  const fp = path.join(OUT, "footer_scrolled.png");
  fs.writeFileSync(fp, Buffer.from(shot.data, "base64"));
  const im = loadPNG(fp);
  const cnt = new Map(); let green = 0;
  for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
    const o = y * im.stride + x * im.bpp; const c = [im.out[o], im.out[o + 1], im.out[o + 2]];
    const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
    if (Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40 && Math.abs(c[2] - 0x50) < 40 && c[1] > c[2]) green++;
  }
  const bgE = [...cnt.entries()].map(([k, n]) => [k.split(",").map(Number), n])
    .filter(([c]) => !(Math.abs(c[0] - 0x7d) < 40 && Math.abs(c[1] - 0x8a) < 40)).sort((a, b) => b[1] - a[1])[0][0];
  console.log(`\n=== FOOTER mark real pixels ===`);
  console.log(`  canvas ${im.W}x${im.H}, green ink px ${green}`);
  console.log(`  modal local background ${hex(bgE)} (lum ${lum(bgE).toFixed(4)})`);
  console.log(`  contrast(brand #7d8a50 vs local bg) = ${contrast([0x7d, 0x8a, 0x50], bgE).toFixed(2)}:1`);
  console.log(`  footer computed bg: ${m.footerBg}`);

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
