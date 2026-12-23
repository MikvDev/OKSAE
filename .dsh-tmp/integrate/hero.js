// What is the glass navbar actually over? Render the page with the nav pill hidden vs shown
// is intrusive; instead sample the page background just outside the pill (y > pill bottom).
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9226;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(g) * 0 + 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return +((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2); };

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileCDP5"),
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
  await send("Page.navigate", { url: "http://127.0.0.1:3411/" });
  await sleep(4500);
  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});'ok'`, returnByValue: true });
  await sleep(600);

  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 260, scale: 1 } });
  fs.writeFileSync(path.join(OUT, "hero.png"), Buffer.from(r.data, "base64"));
  const im = loadPNG(path.join(OUT, "hero.png"));
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };

  console.log("top-of-page color grid (css px, every 60x20):");
  const hdr = [];
  for (let x = 20; x < 1420; x += 180) hdr.push(String(x).padStart(7));
  console.log("      " + hdr.join(""));
  for (let y = 10; y < 240; y += 20) {
    let line = String(y).padStart(4) + "  ";
    for (let x = 20; x < 1420; x += 180) line += hex(px(x, y)).padStart(7) + " ";
    console.log(line);
  }

  // The navbar pill: sample a horizontal line through the pill at y=48 (mid-pill), across x
  console.log("\nhorizontal scan through the nav pill (y=48):");
  for (let x = 0; x < 1440; x += 80) console.log(`   x=${String(x).padStart(4)} ${hex(px(x, 48))}  vs brand ${contrast([0x7d,0x8a,0x50], px(x,48))}:1  vs sage ${contrast([0xa4,0xaa,0x91], px(x,48))}:1`);
})();
