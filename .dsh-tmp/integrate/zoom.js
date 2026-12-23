// Screenshot the LIVE page's navbar strip and footer strip precisely, then measure the marks.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9223;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileCDP2"),
  `--remote-debugging-port=${PORT}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" });

(async () => {
  let ver = null;
  for (let i = 0; i < 40; i++) { try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(500); } }
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list.find(t => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } };
  await new Promise(r => (ws.onopen = r));
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:3411/" });
  await sleep(4500);

  // Freeze animations at their END state so the final artwork is captured.
  await send("Runtime.evaluate", { expression: `document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}}); 'ok'`, returnByValue: true });
  await sleep(600);

  async function shot(name, clip) {
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...clip, scale: 4 } });
    const p = path.join(OUT, name + ".png");
    fs.writeFileSync(p, Buffer.from(r.data, "base64"));
    return p;
  }

  // mark rects (device px, scale 1). Navbar mark at 85,34 28x28; footer mark at 130,3992 28x28.
  const navShot = await shot("zoom_nav", { x: 70, y: 22, width: 60, height: 52 });
  const footShot = await shot("zoom_foot", { x: 115, y: 3980, width: 60, height: 52 });

  const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
  function report(label, p, bgExpect) {
    const im = loadPNG(p);
    const px = (x, y) => { const o = y * im.stride + x * im.bpp; return [im.out[o], im.out[o + 1], im.out[o + 2]]; };
    console.log(`\n=== ${label} (${im.W}x${im.H} @4x) ===`);
    const cnt = new Map();
    let mnX = 1e9, mxX = -1, mnY = 1e9, mxY = -1, n = 0;
    for (let y = 0; y < im.H; y++) for (let x = 0; x < im.W; x++) {
      const c = px(x, y); const k = c.join(","); cnt.set(k, (cnt.get(k) || 0) + 1);
      if (Math.abs(c[0] - 0x7d) < 30 && Math.abs(c[1] - 0x8a) < 30 && Math.abs(c[2] - 0x50) < 30) { n++; if (x < mnX) mnX = x; if (x > mxX) mxX = x; if (y < mnY) mnY = y; if (y > mxY) mxY = y; }
    }
    console.log("  top colors:", [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => hex(k.split(",").map(Number)) + "x" + v).join(" "));
    console.log(`  brand #7d8a50-ish px: ${n}` + (n ? ` bbox ${mnX},${mnY}..${mxX},${mxY} => ${((mxX - mnX + 1) / 4).toFixed(1)}x${((mxY - mnY + 1) / 4).toFixed(1)} css px` : ""));
    // ASCII to SEE the ring+tree
    console.log("  ASCII (brand=G, ivory=#, dark=.):");
    for (let y = 0; y < im.H; y += 6) {
      let line = "";
      for (let x = 0; x < im.W; x += 4) {
        const c = px(x, y);
        const green = Math.abs(c[0] - 0x7d) < 45 && Math.abs(c[1] - 0x8a) < 45 && Math.abs(c[2] - 0x50) < 45 && c[1] > c[2];
        const ivory = c[0] > 175 && c[1] > 175 && c[2] > 165;
        const dark = c[0] < 70 && c[1] < 70 && c[2] < 70;
        line += green ? "G" : ivory ? "#" : dark ? "." : "+";
      }
      console.log("    " + line);
    }
  }
  report("NAVBAR mark", navShot);
  report("FOOTER mark", footShot);

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
