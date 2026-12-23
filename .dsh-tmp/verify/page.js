// Real-page verification pipeline (check 2): start a Next server on a free port, wait for it to serve,
// fetch the HTML, screenshot with headless Edge, measure navbar/footer logo visibility, then KILL the server.
// Robustness: child is spawned detached-in-own-process-group and killed with taskkill /T so no orphan is left.
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http");
const { spawn, execFileSync } = require("child_process");
const { loadPNG } = require("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/pngload.js");

const ROOT = "C:/Users/ResTIC55/Documents/OKSAE";
const OUT = path.join(ROOT, ".dsh-tmp/verify");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = Number(process.env.VERIFY_PORT || 3111);
const FORBIDDEN_PORT = 3080; // harness GUI - never touch

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function portInUse(port) {
  try {
    const o = execFileSync("powershell", ["-NoProfile", "-Command",
      `(Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Measure-Object).Count`],
      { encoding: "utf8" });
    return Number(o.trim()) > 0;
  } catch { return false; }
}

function killTree(pid) {
  try { execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" }); }
  catch (e) { /* already gone */ }
}

function get(url, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, res => {
      let d = "";
      res.on("data", c => d += c);
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: d }));
    });
    req.on("error", reject);
    req.setTimeout(timeoutMs, () => { req.destroy(new Error("timeout")); });
  });
}

async function startServer({ mode = "dev", port = PORT, extraEnv = {} } = {}) {
  if (port === FORBIDDEN_PORT) throw new Error("refusing to use the harness GUI port 3080");
  if (portInUse(port)) throw new Error(`port ${port} already in use - refusing to disturb it`);
  const logFile = path.join(OUT, `server-${mode}-${port}.log`);
  const out = fs.openSync(logFile, "w");
  const args = mode === "dev" ? ["run", "dev", "--", "-p", String(port)] : ["run", "start", "--", "-p", String(port)];
  const child = spawn("npm", args, {
    cwd: ROOT, shell: true, windowsHide: true,
    stdio: ["ignore", out, out], detached: false,
    env: { ...process.env, PORT: String(port), NEXT_TELEMETRY_DISABLED: "1", ...extraEnv },
  });
  let up = false, waited = 0;
  const url = `http://127.0.0.1:${port}/`;
  while (waited < 180000) {
    await sleep(1500); waited += 1500;
    if (child.exitCode !== null) break;
    try { const r = await get(url, 5000); if (r.status >= 200) { up = true; break; } } catch { }
  }
  return { child, url, up, waited, logFile, port, mode };
}

// Kill by PORT as well as by pid tree: `npm run start` spawns `next start` as a grandchild that
// survives killing the npm wrapper, and taskkill /T does not always cross the shell boundary.
function pidsOnPort(port) {
  try {
    const o = execFileSync("powershell", ["-NoProfile", "-Command",
      `(Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | Sort-Object -Unique) -join ','`],
      { encoding: "utf8" });
    return o.trim().split(",").map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n > 0);
  } catch { return []; }
}

function stopServer(s) {
  if (!s) return;
  const port = s.port;
  try { s.child.kill(); } catch { }
  if (s.child.pid) killTree(s.child.pid);
  // sweep anything still listening on our port (loop until gone, bounded)
  for (let i = 0; i < 12; i++) {
    const pids = pidsOnPort(port);
    if (!pids.length) break;
    for (const pid of pids) killTree(pid);
    try { execFileSync("powershell", ["-NoProfile", "-Command", "Start-Sleep -Milliseconds 400"], { stdio: "ignore" }); } catch { }
  }
}

function edgeShot(url, pngPath, size, extraArgs = []) {
  const ud = path.join(os.tmpdir(), `edgepage-${process.pid}-${Date.now()}`);
  fs.mkdirSync(ud, { recursive: true });
  const args = ["--headless=new", "--no-sandbox", `--user-data-dir=${ud}`, "--disable-gpu",
    "--hide-scrollbars", "--virtual-time-budget=6000", ...extraArgs,
    `--screenshot=${pngPath}`, `--window-size=${size[0]},${size[1]}`, url];
  let err = "";
  try { execFileSync(EDGE, args, { stdio: ["ignore", "ignore", "pipe"], timeout: 180000 }); }
  catch (e) { err = String(e.stderr || e.message); }
  if (!fs.existsSync(pngPath)) throw new Error(`no screenshot from Edge: ${err}\nargs=${args.join(" ")}`);
  return pngPath;
}

// count distinctive logo geometry occurrences in HTML
function countGeometry(html) {
  const pats = {
    'r="792"': /r="792"/g,
    'TREE prefix M966 1732': /M966 1732/g,
    'stroke-width 67 / strokeWidth 67': /stroke-?width="?67"?/gi,
    'evenodd fill-rule': /fill-?rule="?evenodd"?/gi,
    'brand color 7d8a50': /#7d8a50/gi,
    'svg tag': /<svg\b/g,
    'OKSAE': /OKSAE/g,
    'fonts.googleapis.com': /fonts\.googleapis\.com/gi,
    'prefers-reduced-motion': /prefers-reduced-motion/gi,
    'stroke-dasharray': /stroke-dasharray/gi,
  };
  const r = {};
  for (const [k, re] of Object.entries(pats)) r[k] = (html.match(re) || []).length;
  return r;
}

function analyzeRegion(pngPath, region, bg) {
  const img = loadPNG(pngPath);
  const { W, H, bpp, stride, out } = img;
  const [rx, ry, rw, rh] = region;
  let ink = 0, tot = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = ry; y < Math.min(H, ry + rh); y++) for (let x = rx; x < Math.min(W, rx + rw); x++) {
    tot++;
    const o = y * stride + x * bpp;
    const d = Math.abs(out[o] - bg[0]) + Math.abs(out[o + 1] - bg[1]) + Math.abs(out[o + 2] - bg[2]);
    if (d > 24) { ink++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const empty = x1 < 0;
  const bbw = empty ? 0 : x1 - x0 + 1, bbh = empty ? 0 : y1 - y0 + 1;
  return { ink, tot, pctOfRegion: (100 * ink) / Math.max(1, tot), bbox: empty ? null : [x0, y0, x1, y1], bbSize: [bbw, bbh], pctOfBbox: empty ? 0 : (100 * ink) / (bbw * bbh), imgW: W, imgH: H };
}

module.exports = { startServer, stopServer, get, edgeShot, countGeometry, analyzeRegion, portInUse, killTree, pidsOnPort, PORT, FORBIDDEN_PORT };

// ---- self-test: prove the pipeline works on the CURRENT (pre-integration) site
if (require.main === module) {
  (async () => {
    const s = await startServer({ mode: "dev", port: PORT });
    console.log(`server mode=${s.mode} port=${s.port} up=${s.up} after ${s.waited}ms log=${s.logFile}`);
    if (!s.up) {
      console.log("--- server log tail ---");
      console.log(fs.readFileSync(s.logFile, "utf8").split("\n").slice(-40).join("\n"));
      stopServer(s); return;
    }
    try {
      const r = await get(s.url);
      console.log("HTTP", r.status, "bytes", r.body.length);
      console.log("geometry counts:", JSON.stringify(countGeometry(r.body), null, 2));
      const png = path.join(OUT, "selftest-page.png");
      edgeShot(s.url, png, [1440, 1000]);
      console.log("screenshot", png, fs.statSync(png).size, "bytes");
      console.log("full-page region sample:", JSON.stringify(analyzeRegion(png, [0, 0, 1440, 1000], [241, 238, 229])));
    } finally {
      stopServer(s);
      await sleep(2000);
      console.log("port free after kill:", !portInUse(PORT));
    }
  })().catch(e => { console.error("ERR", e); process.exit(1); });
}
