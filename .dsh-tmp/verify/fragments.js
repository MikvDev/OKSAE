// Locate the two real logo marks by their viewBox + geometry in the dumped DOM,
// then determine their on-page position via a rendering probe: inject markers is not allowed
// (read-only on the user's server), so instead we render OUR OWN copy of the component in a
// controlled page at the exact same classNames and compare.
// Here: extract the two mark HTML fragments and report their exact structure.
const fs = require("fs"), path = require("path");
const OUT = "C:/Users/ResTIC55/Documents/OKSAE/.dsh-tmp/verify";

const html = fs.readFileSync(path.join(OUT, process.argv[2] || "dom-3000.html"), "utf8");

// find real mark fragments: they contain r="792"
const re = /<svg[^>]*viewBox="140\.5 140\.5 1651 1651"[\s\S]*?<\/svg>/g;
let m, i = 0;
const frags = [];
while ((m = re.exec(html)) !== null) {
  const before = html.slice(Math.max(0, m.index - 600), m.index);
  const nearestFooter = html.lastIndexOf("<footer", m.index);
  const nearestHeader = html.lastIndexOf("<header", m.index);
  const where = nearestFooter > nearestHeader && nearestFooter !== -1 ? "footer" : "navbar";
  frags.push({ i: i++, where, offset: m.index, len: m[0].length, html: m[0], before: before.replace(/\s+/g, " ").slice(-260) });
}
console.log(`found ${frags.length} logo SVG fragments (viewBox 140.5 ...)\n`);
for (const f of frags) {
  console.log(`=== fragment ${f.i} [${f.where}] offset=${f.offset} length=${f.len} ===`);
  console.log("context before: ..." + f.before);
  const svgOpen = (f.html.match(/^<svg[^>]*>/) || [])[0];
  console.log("svg open tag  : " + svgOpen);
  console.log("has circle792 : " + /r="792"/.test(f.html));
  console.log("has tree      : " + /M966 1732/.test(f.html));
  console.log("mask id       : " + ((f.html.match(/<mask id="([^"]*)"/) || [])[1] || "NONE"));
  console.log("style block   : " + ((f.html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || "NONE").replace(/\s+/g, " ").slice(0, 300));
  // the wrapper div before the svg
  const wrap = html.slice(Math.max(0, f.offset - 260), f.offset);
  console.log("wrapper div   : " + (wrap.match(/<div[^>]*>$/) || ["(not directly preceding)"])[0]);
  console.log("");
}
fs.writeFileSync(path.join(OUT, "mark-fragments.json"), JSON.stringify(frags.map(f => ({ where: f.where, offset: f.offset, len: f.len })), null, 2));
console.log("WROTE mark-fragments.json");
