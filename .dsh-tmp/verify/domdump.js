// Dump the post-JS DOM of a URL via Edge --dump-dom and analyze the two logo instances.
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

function dumpDom(url, { budget = 8000, tag = "dump" } = {}) {
  const ud = path.join(os.tmpdir(), `edgedom-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  const args = ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    `--virtual-time-budget=${budget}`, "--dump-dom", url];
  let outText = "";
  try {
    outText = execFileSync(EDGE, args, { encoding: "utf8", timeout: 120000, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  } catch (e) { outText = (e.stdout || "").toString(); if (!outText) throw new Error("dump-dom failed: " + e.message); }
  const f = path.join(OUT, `dom-${tag}.html`);
  fs.writeFileSync(f, outText);
  return { html: outText, file: f };
}

function count(html, re) { return (html.match(re) || []).length; }

function analyze(html) {
  const r = {
    bytes: html.length,
    r792: count(html, /r="792"/g),
    treePrefix: count(html, /M966 1732/g),
    evenodd: count(html, /fill-rule="evenodd"/gi),
    brandColor: count(html, /#7d8a50/gi),
    roleImg: count(html, /role="img"/g),
    ariaOksae: count(html, /aria-label="OKSAE"/g),
    dasharray: count(html, /stroke-dasharray/gi),
    reducedMotion: count(html, /prefers-reduced-motion/gi),
    googleapis: count(html, /fonts\.googleapis\.com/gi),
    tightViewBox: count(html, /viewBox="140\.5 140\.5 1651 1651"/g),
    fullViewBox: count(html, /viewBox="0 0 1932 1932"/g),
    oksaeWord: count(html, /OKSAE/g),
    footerTag: count(html, /<footer/gi),
    headerTag: count(html, /<header/gi),
    navTag: count(html, /<nav/gi),
  };
  // extract each role="img" instance and describe it
  r.instances = [];
  const re = /role="img"/g; let m;
  while ((m = re.exec(html)) !== null) {
    const start = Math.max(0, m.index - 400);
    const ctx = html.slice(start, m.index + 500);
    const nearestFooter = html.lastIndexOf("<footer", m.index);
    const nearestHeader = html.lastIndexOf("<header", m.index);
    let where = "unknown";
    if (nearestFooter > nearestHeader && nearestFooter !== -1) where = "footer";
    else if (nearestHeader !== -1) where = "header/navbar";
    r.instances.push({
      offset: m.index, where,
      ariaLabel: (ctx.match(/aria-label="([^"]*)"/) || [])[1] || null,
      className: (ctx.match(/class="([^"]*)"/) || [])[1] || null,
      viewBox: (ctx.match(/viewBox="([^"]*)"/) || [])[1] || null,
      svgWidth: (ctx.match(/<svg[^>]*\bwidth="([^"]*)"/) || [])[1] || null,
      svgHeight: (ctx.match(/<svg[^>]*\bheight="([^"]*)"/) || [])[1] || null,
      svgStyle: (ctx.match(/<svg[^>]*style="([^"]*)"/) || [])[1] || null,
      hasCircle792: /r="792"/.test(ctx),
      hasTree: /M966 1732/.test(ctx),
      maskId: (ctx.match(/<mask id="([^"]*)"/) || [])[1] || null,
    });
  }
  return r;
}

module.exports = { dumpDom, analyze };

if (require.main === module) {
  const url = process.argv[2] || "http://127.0.0.1:3000/";
  const tag = process.argv[3] || "3000";
  const { html, file } = dumpDom(url, { tag });
  console.log("dumped", html.length, "bytes ->", file);
  const r = analyze(html);
  console.log(JSON.stringify(r, null, 2));
}
