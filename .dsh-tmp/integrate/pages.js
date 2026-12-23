// Confirm the two marks land in navbar vs footer, in the real served HTML.
const fs = require("fs");
const http = require("http");

function get(url) {
  return new Promise((res, rej) => {
    http.get(url, r => { let d = ""; r.on("data", c => (d += c)); r.on("end", () => res(d)); }).on("error", rej);
  });
}

(async () => {
  const html = await get("http://127.0.0.1:3411/");
  fs.writeFileSync("C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/integrate/served.html", html);

  const navIdx = html.indexOf("<header");
  const footIdx = html.indexOf("<footer");
  console.log("header tag at", navIdx, "| footer tag at", footIdx, "| html len", html.length);

  const marks = [];
  const re = /<svg[^>]*viewBox="140\.5 140\.5 1651 1651"[\s\S]*?<\/svg>/g;
  let m;
  while ((m = re.exec(html)) !== null) marks.push({ start: m.index, len: m[0].length, svg: m[0] });
  console.log("marks found:", marks.length);

  marks.forEach((k, i) => {
    const where = k.start > navIdx && k.start < footIdx ? "NAVBAR (inside <header>, before <footer>)"
      : k.start > footIdx ? "FOOTER (after <footer>)" : "BEFORE HEADER (?)";
    const wrapper = html.slice(Math.max(0, k.start - 420), k.start);
    const cls = [...wrapper.matchAll(/class="([^"]*)"/g)].map(x => x[1]).slice(-3);
    console.log(`\n--- mark #${i + 1} @${k.start} -> ${where} ---`);
    console.log("  svg length:", k.len);
    console.log("  svg opening tag:", k.svg.slice(0, 150).replace(/\s+/g, " "));
    console.log("  nearest preceding classes:", JSON.stringify(cls));
    console.log("  has #7d8a50 fill:", /fill="#7d8a50"/.test(k.svg));
    console.log("  has circle r=792 sw=67:", /r="792"/.test(k.svg) && /stroke-width="67"/.test(k.svg));
    console.log("  has tree path:", /M966 1732L899 1730/.test(k.svg));
    console.log("  has mask:", /<mask/.test(k.svg));
    console.log("  has reduced-motion:", /prefers-reduced-motion/.test(k.svg));
    console.log("  has text-sage on wrapper:", cls.some(c => /text-sage/.test(c)));
    console.log("  inline width/height attrs:", /<svg[^>]*\swidth="/.test(k.svg) ? "YES (size-driven)" : "no (className-driven, correct)");
  });

  // spacing between the brand name and mark, to confirm size control via class
  console.log("\n=== h-7 w-7 class present near each mark ===");
  marks.forEach((k, i) => {
    const w = html.slice(Math.max(0, k.start - 420), k.start + 60);
    console.log(`  mark #${i + 1}: h-7 w-7 => ${/h-7 w-7/.test(w)}`);
  });
})();
