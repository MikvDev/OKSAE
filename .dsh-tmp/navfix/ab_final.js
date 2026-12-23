// DEFINITIVE before/after on the properly-styled page (user's dev server :3000, which
// serves the current code WITH CSS). Profile lives in OS temp (outside the repo).
//
// Measures, per video frame:
//   BEFORE: chip removed -> green ink vs raw video backdrop
//   AFTER : chip present -> green ink vs the chip (its true adjacent background)
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = Number(process.env.CDPPORT || 9290);
const SITE = process.env.SITEURL || "http://127.0.0.1:3000/";
const MODE = process.env.MODE || "after";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
const BRAND = [0x7d, 0x8a, 0x50];

const udd = path.join(os.tmpdir(), `oksafe-ab-${MODE}-` + Date.now());
const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required", "--user-data-dir=" + udd,
  `--remote-debugging-port=${PORT}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" });

(async () => {
  for (let i = 0; i < 40; i++) { try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(500); } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const ws = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl);
  let id = 0; const pending = new Map(); const events = [];
  const send = (m, p = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method: m, params: p })); });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.method) events.push(m); if (m.id && pending.has(m.id)) { const q = pending.get(m.id); pending.delete(m.id); m.error ? q.rej(new Error(JSON.stringify(m.error))) : q.res(m.result); } };
  await new Promise(r => (ws.onopen = r));
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: SITE });
  for (let i = 0; i < 80; i++) { if (events.some(e => e.method === "Page.loadEventFired")) break; await sleep(250); }
  await sleep(4000);

  // sanity: is the page actually styled?
  const sanity = await send("Runtime.evaluate", { expression: `(()=>({css:[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.sheet?l.sheet.cssRules.length:-1),font:getComputedStyle(document.body).fontFamily,docH:document.documentElement.scrollHeight}))()`, returnByValue: true });
  console.log("page sanity:", JSON.stringify(sanity.result.value));
  if (sanity.result.value.css.some(n => n <= 0)) { console.log("!! CSS NOT LOADED - aborting"); ws.close(); child.kill(); return; }

  const marks = await send("Runtime.evaluate", { expression: `(()=>[...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')].map(s=>{const r=s.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height,footer:!!s.closest('footer')}}))()`, returnByValue: true });
  const navMark = marks.result.value.find(m => !m.footer);
  console.log(`navbar mark doc-coords: x=${navMark.x.toFixed(1)} y=${navMark.y.toFixed(1)} ${navMark.w}x${navMark.h}`);

  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});'ok'`, returnByValue: true });

  if (MODE === "before") {
    const r = await send("Runtime.evaluate", { expression: `(()=>{const n=document.querySelectorAll('span[aria-hidden="true"].bg-graphite').length;document.querySelectorAll('span[aria-hidden="true"].bg-graphite').forEach(c=>c.remove());return n;})()`, returnByValue: true });
    console.log(`MODE=before: removed ${r.result.value} chip(s)`);
  } else {
    const r = await send("Runtime.evaluate", { expression: `document.querySelectorAll('span[aria-hidden="true"].bg-graphite').length`, returnByValue: true });
    console.log(`MODE=after: ${r.result.value} chip(s) present`);
  }
  await sleep(400);

  const clip = { x: Math.max(0, navMark.x - 3), y: Math.max(0, navMark.y - 3), width: navMark.w + 6, height: navMark.h + 6, scale: 8 };
  const N = Number(process.env.FRAMES || 12);
  const rows = [];
  for (let i = 0; i < N; i++) {
    const b = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip });
    const fp = path.join(OUT, `${MODE}_f${i}.png`);
    fs.writeFileSync(fp, Buffer.from(b.data, "base64"));
    const im = loadPNG(fp);
    const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
    let green = 0; const cnt = new Map();
    for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
      const c = px(x, y); const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
      if (Math.abs(c[0] - 0x7d) < 50 && Math.abs(c[1] - 0x8a) < 50 && Math.abs(c[2] - 0x50) < 50 && c[1] > c[2]) green++;
    }
    const entries = [...cnt.entries()].map(([k, n]) => [k.split(",").map(Number), n]);
    const bgE = entries.filter(([c]) => !(Math.abs(c[0] - 0x7d) < 50 && Math.abs(c[1] - 0x8a) < 50)).sort((a, b2) => b2[1] - a[1])[0];
    rows.push({ i, bg: bgE[0], green, c: contrast(BRAND, bgE[0]) });
    await sleep(260);
  }

  console.log(`\nper-frame (${MODE.toUpperCase()}):`);
  for (const r of rows) console.log(`  frame ${String(r.i).padStart(2)}: local bg ${hex(r.bg)} lum ${lum(r.bg).toFixed(4)}  contrast(brand) = ${r.c.toFixed(2)}:1   (ink px ${r.green})`);

  const cs = rows.map(r => r.c).sort((a, b) => a - b);
  const q = p => cs[Math.floor(p * (cs.length - 1))];
  console.log(`\n=== ${MODE.toUpperCase()} SUMMARY: brand #7d8a50 vs its local background ===`);
  console.log(`  worst ${cs[0].toFixed(2)}:1   p5 ${q(0.05).toFixed(2)}:1   median ${q(0.5).toFixed(2)}:1   best ${cs[cs.length - 1].toFixed(2)}:1`);
  console.log(`  frames below 3:1 = ${cs.filter(v => v < 3).length}/${cs.length}`);

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
