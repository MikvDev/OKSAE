// Generate the three deliverables by lifting geometry VERBATIM from the
// authoritative LogoAnimada.jsx (never retyped by hand).
const fs = require("fs");
const path = require("path");

const SRC =
  "C:\\Users\\ResTIC55\\.dsh\\attachments\\v1\\files\\3c\\3c79d47431f94922809f47da463ea9d312b18b42313de5f62adfd557189c4106\\LogoAnimada.jsx";
const REPO = "C:\\Users\\ResTIC55\\Documents\\OKSAE";
const OUT = path.join(REPO, ".dsh-tmp", "integrate");

const text = fs.readFileSync(SRC, "utf8");

const treeMatch = text.match(/const TREE =\s*\r?\n\s*"([^"]+)"/);
if (!treeMatch) throw new Error("TREE not found");
const TREE = treeMatch[1];

const flowMatch = text.match(/const FLOW = \[([\s\S]*?)\n\];/);
if (!flowMatch) throw new Error("FLOW not found");
const FLOW = eval("[" + flowMatch[1] + "]");

const checks = [];
const assert = (name, cond) => {
  checks.push([name, cond]);
  if (!cond) throw new Error("FAILED: " + name);
};

assert("TREE length 3791", TREE.length === 3791);
assert("TREE head M966 1732L", TREE.slice(0, 10) === "M966 1732L");
assert("TREE ends Z", TREE.slice(-1) === "Z");
assert("source viewBox 0 0 1932 1932", text.includes('viewBox="0 0 1932 1932"'));
assert("source fillRule evenodd", text.includes('fillRule="evenodd"'));
assert("source brand color #7d8a50", text.includes("#7d8a50"));
assert("source r=792 strokeWidth=67", text.includes('r="792"') && text.includes('strokeWidth="67"'));
assert("FLOW has 14 rows", FLOW.length === 14);
assert("source HAS google fonts import", text.includes("fonts.googleapis.com"));

const nums = TREE.match(/-?\d+(?:\.\d+)?/g).map(Number);
const xs = [], ys = [];
for (let i = 0; i < nums.length; i += 2) { xs.push(nums[i]); ys.push(nums[i + 1]); }
const xmin = Math.min(...xs), xmax = Math.max(...xs);
const ymin = Math.min(...ys), ymax = Math.max(...ys);
assert("TREE bbox exactly 200..1732", xmin === 200 && xmax === 1732 && ymin === 200 && ymax === 1732);
assert("ring outer = 966+/-825.5", 966 - 792 - 33.5 === 140.5 && 966 + 792 + 33.5 === 1791.5);

const FLOW_ROWS = FLOW.map(([d, s, l]) => `  [${JSON.stringify(d)}, ${s}, ${l}],`).join("\n");
const VB = "140.5 140.5 1651 1651";

// ---- 1. LogoAnimada.jsx (geometry + FLOW verbatim, @import removed, tight viewBox)
const logoJsx = [
  'import { useId } from "react";',
  '',
  '// Geometria da marca — arte original do usuário, verbatim.',
  'export const TREE =',
  '  "' + TREE + '";',
  '',
  '// viewBox apertado: o anel externo vai de 966-825.5 a 966+825.5.',
  'export const MARK_VIEW_BOX = "' + VB + '";',
  '',
  '// [linha central do galho, início, duração] (frações do tempo total)',
  'const FLOW = [',
  FLOW_ROWS,
  '];',
  '',
  'export default function LogoAnimada({',
  '  size = 120,',
  '  color = "#7d8a50",',
  '  duration = 1,',
  '  name = "OKSAE",',
  '  fontFamily = "\'Poppins\', sans-serif",',
  '  className = "",',
  '  showName = true,',
  '  animate = true,',
  '}) {',
  '  const id = useId().replace(/:/g, "");',
  '',
  '  return (',
  '    <div',
  '      role="img"',
  '      aria-label={name}',
  '      className={className}',
  '      style={{ display: "inline-flex", alignItems: "center", gap: size * 0.08 }}',
  '    >',
  '      <svg',
  '        width={showName ? size : undefined}',
  '        height={showName ? size : undefined}',
  '        viewBox={MARK_VIEW_BOX}',
  '        aria-hidden="true"',
  '        style={showName ? undefined : { width: "100%", height: "100%", display: "block" }}',
  '      >',
  '        <style>{`',
  '        .${id} { stroke-dasharray: 1 2; stroke-dashoffset: 1; animation: ${id} linear forwards; }',
  '        @keyframes ${id} { to { stroke-dashoffset: 0; } }',
  '        .${id}-nome { opacity: 0; transform: translateY(35%); animation: ${id}-fadeup 0.5s cubic-bezier(0.22, 1, 0.36, 1) ${duration}s forwards; }',
  '        @keyframes ${id}-fadeup { to { opacity: 1; transform: translateY(0); } }',
  '        @media (prefers-reduced-motion: reduce) {',
  '          .${id} { animation: none; stroke-dashoffset: 0; }',
  '          .${id}-nome { animation: none; opacity: 1; transform: none; }',
  '        }',
  '      `}</style>',
  '',
  '        <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="140.5" y="140.5" width="1651" height="1651">',
  '          {FLOW.map(([d, start, length]) => (',
  '            <path',
  '              key={d}',
  '              className={animate ? id : undefined}',
  '              d={d}',
  '              pathLength="1"',
  '              fill="none"',
  '              stroke="white"',
  '              strokeWidth="150"',
  '              style={{',
  '                animationDelay: `${start * duration}s`,',
  '                animationDuration: `${length * duration}s`,',
  '                strokeDashoffset: animate ? undefined : 0,',
  '              }}',
  '            />',
  '          ))}',
  '        </mask>',
  '',
  '        {/* círculo: fixo */}',
  '        <circle cx="966" cy="966" r="792" fill="none" stroke={color} strokeWidth="67" />',
  '',
  '        {/* árvore: animada */}',
  '        <path d={TREE} fill={color} fillRule="evenodd" mask={`url(#${id}-m)`} />',
  '      </svg>',
  '',
  '      {showName && (',
  '        /* nome: sobe com fade quando a árvore termina */',
  '        <span style={{ display: "inline-block", overflow: "hidden" }}>',
  '          <span',
  '            className={`${id}-nome`}',
  '            style={{',
  '              display: "inline-block",',
  '              color,',
  '              fontFamily,',
  '              fontSize: size * 0.72,',
  '              fontWeight: 600,',
  '              letterSpacing: "0.08em",',
  '              lineHeight: 1.2,',
  '              whiteSpace: "nowrap",',
  '            }}',
  '          >',
  '            {name}',
  '          </span>',
  '        </span>',
  '      )}',
  '    </div>',
  '  );',
  '}',
  '',
].join("\n");

// ---- 2. BrandMark.tsx  (signature unchanged; fills its className box)
const brandMark = [
  'import LogoAnimada from "./LogoAnimada";',
  '',
  '/**',
  ' * Símbolo da marca: a árvore dentro do círculo.',
  ' *',
  ' * Cor — usa o verde da própria marca (#7d8a50) em vez de herdar `currentColor`.',
  ' * Os dois chamadores passam `text-sage` (--color-sage #a4aa91); sobre o marfim da',
  ' * página (#f1eee5) isso dá 2.07:1, abaixo do mínimo de 3:1 da WCAG 1.4.11 para',
  ' * elementos gráficos. O verde da marca dá 3.22:1 sobre o marfim e 4.07:1 sobre o',
  ' * grafite do rodapé (#222722) — passa nos dois fundos em que o símbolo aparece.',
  ' *',
  ' * Tamanho — continua vindo do `className` do chamador (h-7 w-7). O viewBox',
  ' * acompanha a arte, então o símbolo preenche a caixa sem sobra morta.',
  ' */',
  'export default function BrandMark({ className = "" }: { className?: string }) {',
  '  return (',
  '    <LogoAnimada',
  '      color="#7d8a50"',
  '      size={28}',
  '      duration={0.9}',
  '      name="OKSAE"',
  '      className={className}',
  '      showName={false}',
  '    />',
  '  );',
  '}',
  '',
].join("\n");

// ---- 3. public/logo.svg (static final state)
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + VB + '" width="512" height="512" role="img" aria-label="OKSAE">',
  '  <title>OKSAE</title>',
  '  <circle cx="966" cy="966" r="792" fill="none" stroke="#7d8a50" stroke-width="67"/>',
  '  <path d="' + TREE + '" fill="#7d8a50" fill-rule="evenodd"/>',
  '</svg>',
  '',
].join("\n");

assert("generated jsx has no fonts.googleapis", !logoJsx.includes("fonts.googleapis"));
assert("generated jsx has no @import", !logoJsx.includes("@import"));
assert("generated jsx keeps prefers-reduced-motion", logoJsx.includes("prefers-reduced-motion: reduce"));
assert("generated jsx keeps useId", logoJsx.includes("useId"));
assert("generated jsx keeps TREE verbatim", logoJsx.includes(TREE));
assert("generated jsx viewBox tight", logoJsx.includes('MARK_VIEW_BOX = "' + VB + '"'));
assert("svg has no remote ref", !/https?:\/\//.test(svg.replace("http://www.w3.org/2000/svg", "")));
assert("svg has no <image>", !svg.includes("<image"));

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "LogoAnimada.jsx"), logoJsx);
fs.writeFileSync(path.join(OUT, "BrandMark.tsx"), brandMark);
fs.writeFileSync(path.join(OUT, "logo.svg"), svg);

for (const [n, ok] of checks) console.log((ok ? "ok    " : "FAIL  ") + n);
console.log("TREE bytes:", TREE.length, "| FLOW rows:", FLOW.length);
console.log("TREE bbox:", xmin, xmax, ymin, ymax);
console.log("viewBox:", VB);
console.log("generated:", OUT);
