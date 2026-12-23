// Robust: screenshot the FULL viewport (no clip), then locate the footer mark's ink by
// scanning for its ring shape in the lower half, and read the modal local background.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9272;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

const udd = path.join(os.tmpdir(), "oksafe-edge-f3-" + Date.now());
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

  // Scroll so the footer is at the BOTTOM of the viewport (natural resting position).
  await send("Runtime.evaluate", { expression: `window.scrollTo(0, document.documentElement.scrollHeight); 'ok'`, returnByValue: true });
  await sleep(900);

  const g = await send("Runtime.evaluate", { expression: `(()=>{const s=[...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')].find(x=>x.closest('footer'));const r=s.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,scrollY};})()`, returnByValue: true });
  const m = g.result.value;
  console.log("footer mark rect (viewport coords):", JSON.stringify(m));

  const shot = await send("Page.captureScreenshot", { format: "png" });
  const fp = path.join(OUT, "viewport_footer.png");
  fs.writeFileSync(fp, Buffer.from(shot.data, "base64"));
  const im = loadPNG(fp);
  console.log(`viewport screenshot ${im.W}x${im.H}`);
  const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };

  // Window around the footer mark
  const X0 = Math.max(0, Math.round(m.x) - 10), Y0 = Math.max(0, Math.round(m.y) - 10);
  const X1 = Math.min(im.W, Math.round(m.x + m.w) + 10), Y1 = Math.min(im.H, Math.round(m.y + m.h) + 10);
  console.log(`\nASCII map of footer mark region x ${X0}..${X1}, y ${Y0}..${Y1}`);
  for (let y = Y0; y < Y1; y++) {
    let line = "";
    for (let x = X0; x < X1; x++) {
      const c = px(x, y);
      const green = Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2];
      const dark = c[0] < 70 && c[1] < 70 && c[2] < 70;
      const ivory = c[0] > 175 && c[1] > 175 && c[2] > 165;
      line += green ? "G" : ivory ? "#" : dark ? "." : "+";
    }
    console.log("  " + line);
  }

  const cnt = new Map(); let green = 0;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const c = px(x, y); const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
    if (Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2]) green++;
  }
  const entries = [...cnt.entries()].map(([k, n]) => [k.split(",").map(Number), n]);
  const greenEntries = entries.filter(([c]) => Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45);
  const bgE = entries.filter(([c]) => !greenEntries.includes(c)).sort((a, b) => b[1] - a[1])[0][0];
  console.log(`\n=== FOOTER mark ===`);
  console.log(`  green ink px ${green}`);
  console.log(`  modal local background ${hex(bgE)} (lum ${lum(bgE).toFixed(4)})`);
  console.log(`  contrast(brand #7d8a50 vs local bg) = ${contrast([0x7d, 0x8a, 0x50], bgE).toFixed(2)}:1`);

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
