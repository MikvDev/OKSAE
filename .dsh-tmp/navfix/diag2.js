// Diagnose: (1) why did BEFORE produce no output? (2) is the chip actually rendering?
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/navfix";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9250;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");

const child = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu",
  "--autoplay-policy=no-user-gesture-required",
  "--user-data-dir=" + path.join(OUT, "edgeprofileD"),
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

  // Inspect the actual DOM the shipped code produces for the navbar mark.
  const dom = await send("Runtime.evaluate", { expression: `(()=>{
    const s=document.querySelector('svg[viewBox="140.5 140.5 1651 1651"]');
    const out=[];
    let el=s;
    for(let i=0;i<4 && el;i++){ const r=el.getBoundingClientRect(); out.push({tag:el.tagName,cls:el.className&&el.className.toString(),rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],bg:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderRadius}); el=el.parentElement; }
    return out;})()`, returnByValue: true });
  console.log("DOM chain from navbar svg upward:");
  console.log(JSON.stringify(dom.result.value, null, 2));

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
