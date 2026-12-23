// Verify whether the page is styled in this browser instance (CSS loading), and if not,
// wait for it explicitly before measuring.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9281;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const udd = path.join(os.tmpdir(), "oksafe-edge-css-" + Date.now());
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
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:3412/" });

  // wait for load event
  for (let i = 0; i < 60; i++) { if (events.some(e => e.method === "Page.loadEventFired")) break; await sleep(250); }
  console.log("load event fired:", events.some(e => e.method === "Page.loadEventFired"));
  await sleep(2500);

  const sheetInfo = await send("Runtime.evaluate", { expression: `(()=>{
    const links=[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>({href:l.href, sheet:!!l.sheet, rules:l.sheet?l.sheet.cssRules.length:null}));
    const marks=[...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')].map(s=>{const r=s.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),footer:!!s.closest('footer')}});
    return {links, marks, docH:document.documentElement.scrollHeight, bodyFont:getComputedStyle(document.body).fontFamily, htmlBg:getComputedStyle(document.documentElement).backgroundColor};})()`, returnByValue: true });
  console.log(JSON.stringify(sheetInfo.result.value, null, 2));

  // Count network responses for CSS
  const css = events.filter(e => e.method === "Network.responseReceived" && /\.css/.test(e.params?.response?.url || ""));
  console.log("\nCSS responses:", css.map(c => `${c.params.response.status} ${c.params.response.url} (${c.params.response.headers["content-length"] || "?"}B)`).join("\n  "));

  const failed = events.filter(e => e.method === "Network.loadingFailed");
  console.log("\nfailed loads:", failed.length, failed.slice(0, 5).map(f => f.params.errorText + " " + (f.params.blockedReason || "")).join(" | "));

  ws.close(); child.kill();
})().catch(e => { console.log("ERR", e.message); child.kill(); });
