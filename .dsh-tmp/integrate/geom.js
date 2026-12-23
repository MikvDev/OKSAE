// Get the actual on-screen geometry of both marks from the live DOM, then crop-render.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

// Inject a measuring script by loading the page from a local file that fetches nothing
// but iframes the live URL? Simpler: use Edge's --dump-dom after JS sets a marker in <title>.
// Instead: render a local HTML that embeds the live page in an iframe is unreliable.
// Best: navigate the live URL, and use the screenshot of the SAME window height as the DOM
// height measured by a probe page that scrolls the footer into view.

(async () => {
  const http = require("http");
  const get = u => new Promise((res, rej) => { http.get(u, r => { let d = ""; r.on("data", c => (d += c)); r.on("end", () => res(d)); }).on("error", rej); });

  const html = await get("http://127.0.0.1:3411/");
  // Inject a script that, after load, writes geometry into document.title, then screenshot.
  const probe = html.replace("</body>", `<script>
    addEventListener('load', () => {
      const marks = [...document.querySelectorAll('svg[viewBox="140.5 140.5 1651 1651"]')].map(s => {
        const r = s.getBoundingClientRect();
        const host = s.parentElement;
        const cs = getComputedStyle(host);
        return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), color: cs.color };
      });
      document.title = 'GEOM:' + JSON.stringify(marks) + '|DH:' + document.documentElement.scrollHeight;
    });
  </script></body>`);
  fs.writeFileSync(path.join(OUT, "probe.html"), probe);

  // Screenshot a local file that renders the live page inside the SAME document is not possible.
  // So: serve the probe from disk and render it full height; it has no CSS (absolute URLs remain
  // /_next/... which will not resolve from file://). Instead point at the server via a query.
  console.log("probe written; using title-dump instead");
})();

// Use Edge --dump-dom with a virtual time budget: the DOM will include the mutated <title>.
const domPath = path.join(OUT, "dom.html");
execFileSync(EDGE, [
  "--headless=new", "--no-sandbox", "--disable-gpu",
  "--user-data-dir=" + path.join(OUT, "edgeprofileD"),
  "--virtual-time-budget=6000", "--dump-dom", "http://127.0.0.1:3411/",
], { stdio: ["ignore", fs.openSync(domPath, "w"), "ignore"] });

const dom = fs.readFileSync(domPath, "utf8");
const t = dom.match(/<title>([\s\S]*?)<\/title>/);
console.log("title:", t ? t[1] : "(none)");
