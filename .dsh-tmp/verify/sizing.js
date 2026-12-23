// Pin down exactly why the two marks size differently.
// Navbar: div.h-7.w-7 inside <a class="flex items-center gap-3">   -> computed display: flex, 28x28
// Footer: div.h-7.w-7 inside <div class="flex items-center gap-3"> -> computed display: inline-flex, 300x300
// Hypothesis: LogoAnimada sets style={{display:"inline-flex"}} INLINE, which beats the class.
// In the navbar the <a> is itself a flex container whose items are stretched/aligned, and the
// inline-flex child participates as a flex item (blockified to `flex`), so h-7 w-7 applies.
// In the footer the same should hold... so measure it properly with a controlled probe.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";
const PROBE = path.join(OUT, "sizing");

const TREE = (() => {
  const dom = fs.readFileSync(path.join(OUT, "dom-3000.html"), "utf8");
  return (dom.match(/<path d="(M966 1732[\s\S]*?)"/) || [])[1] || "";
})();

// exact replica of the component's markup for showName=false
function comp({ inlineStyle = true, svgAttrs = true, cls = "" } = {}) {
  return `<div role="img" aria-label="OKSAE" class="${cls}"${inlineStyle ? ' style="display:inline-flex;align-items:center;gap:2.24px"' : ""}>
<svg viewBox="140.5 140.5 1651 1651" aria-hidden="true" ${svgAttrs ? 'style="width:100%;height:100%;display:block"' : ""}>
<circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>
</svg></div>`;
}

(async () => {
  fs.mkdirSync(PROBE, { recursive: true });
  const css = fs.readFileSync(path.join(OUT, "wrapper-probe", "wrap.html"), "utf8").match(/<style>([\s\S]*?)<\/style>/)[1];
  const row = (label, inner) => `<div class="r"><span class="t">${label}</span>${inner}</div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style><style>
body{margin:0;background:#222;color:#ccc;font:12px monospace}
.r{display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid #444;min-height:60px}
.t{width:330px;color:#ff0}
</style></head><body>
${row("1 navbar: <a class='flex items-center gap-3'> + h-7 w-7", `<a class="flex items-center gap-3">${comp({ cls: "h-7 w-7 text-sage" })}<span>OKSAE</span></a>`)}
${row("2 footer: <div class='flex items-center gap-3'> + h-7 w-7", `<div class="flex items-center gap-3">${comp({ cls: "h-7 w-7 text-sage" })}<span>OKSAE</span></div>`)}
${row("3 NO inline display style + h-7 w-7", `<div class="flex items-center gap-3">${comp({ inlineStyle: false, cls: "h-7 w-7 text-sage" })}<span>OKSAE</span></div>`)}
${row("4 inline display + svg w/h attrs 28", `<div class="flex items-center gap-3"><div role="img" aria-label="OKSAE" class="h-7 w-7 text-sage" style="display:inline-flex;align-items:center;gap:2.24px"><svg viewBox="140.5 140.5 1651 1651" width="28" height="28" aria-hidden="true"><circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/></svg></div><span>OKSAE</span></div>`)}
</body></html>`;
  const hp = path.join(PROBE, "s.html"); fs.writeFileSync(hp, html);
  // use CDP to read computed styles precisely for each row
  const { spawn } = require("child_process");
  const port = 9444;
  const ud = path.join(os.tmpdir(), `edgesz-${process.pid}-${Date.now()}`); fs.mkdirSync(ud, { recursive: true });
  const child = spawn(EDGE, ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    `--remote-debugging-port=${port}`, "--remote-allow-origins=*", "file:///" + hp.replace(/\\/g, "/")], { stdio: "ignore", windowsHide: true });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const http = require("http");
  const hj = p => new Promise((res, rej) => http.get({ host: "127.0.0.1", port, path: p }, r => { let d = ""; r.on("data", c => d += c); r.on("end", () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on("error", rej));
  try {
    let v = null;
    for (let i = 0; i < 40 && !v; i++) { await sleep(400); try { v = await hj("/json/version"); } catch { } }
    const list = await hj("/json/list");
    const page = list.find(t => t.type === "page") || list[0];
    // reuse ws from cdp.js
    const { execFileSync: ex } = require("child_process");
    // simple approach: use Runtime.evaluate through a fresh ws client implemented in cdp module style
    const cdpws = require("./cdpws.js");
    const c = await cdpws(page.webSocketDebuggerUrl);
    await c.send("Runtime.enable");
    await sleep(800);
    const r = await c.send("Runtime.evaluate", {
      returnByValue: true, expression: `(() => {
      const out=[];
      document.querySelectorAll('.r div[role="img"]').forEach((d,i)=>{
        const dr=d.getBoundingClientRect(); const cs=getComputedStyle(d);
        const svg=d.querySelector('svg'); const sr=svg.getBoundingClientRect();
        out.push({row:i+1, cls:d.className, inlineStyle:d.getAttribute('style'),
          display:cs.display, cssW:cs.width, cssH:cs.height, rect:[+dr.width.toFixed(1),+dr.height.toFixed(1)],
          svgRect:[+sr.width.toFixed(1),+sr.height.toFixed(1)]});
      });
      return out; })()` });
    console.log(JSON.stringify(r.result.value, null, 2));
    c.close();
  } finally { try { child.kill(); } catch { } try { execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" }); } catch { } }
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
