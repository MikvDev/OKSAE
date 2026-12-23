# task-4 PARTIAL RESULTS (logo-verifier) — checks 1, 5, 6, 7 complete; 2(navbar)/3 DEFERRED per revision 4

Task-4 owner: logo-verifier, revision 4. Checks 1, 5, 6, 7 are unaffected by task-5 and are DONE.
Checks 2 (navbar portion) and 3 are DEFERRED pending task-5 (navbar contrast fix), which is in flight.

## CHECK 1 — BUILD + TYPES: PASS (after removing a real blocker)
- `npx tsc --noEmit` -> exit code 0.
- `npm run build` -> "Compiled successfully in 32.5s", "Finished TypeScript in 13.1s",
  4/4 static pages generated, routes `/` and `/_not-found`. BUILD_ID U_nCp056l-9PfwlGI9J19 (17:05:20).
- BUILD BLOCKER FOUND AND CLEARED (not the integrator's code, but caused by teammate scratch files):
  the FIRST build attempt failed hard with `TurbopackInternalError: Failed to write app endpoint /page`
  caused by `os error 32` (file in use) reading
  `.dsh-tmp\integrate\edgeprofileHard\Default\Network\SCT Auditing Pending Reports....tmp`.
  Root cause: teammates used `--user-data-dir` INSIDE the repo. `.dsh-tmp\edgeprofile`,
  `.dsh-tmp\edgeprofile2` and `.dsh-tmp\integrate\edgeprofileHard` all existed; Tailwind v4's CSS
  scanner (config has a custom `@tailwindcss/turbopack` loader on `*.css`) walks the tree and tried to
  parse a live Edge profile. After parking those three dirs outside the scanned scope the build passed.
  ACTION FOR LEAD: `.dsh-tmp/**` browser profiles inside the project can break `npm run build` at any
  time for anyone. Recommend telling teammates to put `--user-data-dir` in the OS temp dir (outside the
  repo), and/or adding `.dsh-tmp` to the Turbopack/Tailwind ignore scope. I parked the three profile
  dirs at `.dsh-tmp\verify\parked-edgeprofiles\` — they can be deleted; they are throwaway profiles.
- Note: a benign `tokio-rt-worker ... panicked ... task no longer exists (garbage collected)` line is
  printed AFTER a successful build; it did not affect the artifacts (BUILD_ID + manifests all written).
- Second build (by site-integrator for task-5) produced BUILD_ID kEI_FNx4DTUs16b6SAuxb at 17:09:47.

## CHECK 5 — NO REMOTE FONT FETCH: PASS
- grep over `src/` and `public/`: ZERO occurrences of `fonts.googleapis.com`.
- The only `@import` in src is `@import "tailwindcss"` in globals.css (local, expected).
- Production served HTML: `fonts.googleapis.com` count = 0.

## CHECK 6 — COMPONENT CONTRACT: PASS
`src/components/ui/BrandMark.tsx` contains exactly:
`export default function BrandMark({ className = "" }: { className?: string })`
Both callers unchanged and still pass only className:
- Navbar.tsx:28 `<BrandMark className="h-7 w-7 text-sage" />`
- Footer.tsx:13 `<BrandMark className="h-7 w-7 text-sage" />`
(Note: BrandMark passes `showName={false}`, `size={28}`, `color="#7d8a50"` to LogoAnimada internally.
 The callers' `text-sage` is now vestigial because the colour is hardcoded — cosmetic, not a defect.)

## CHECK 7 — FIDELITY CROSS-CHECK: PASS, IoU 0.9661
`public/logo.svg` rendered via headless Edge, binarized, cropped to bbox, normalized to 256, compared
to my retained PNG ground truth (bbox 1750x1750, ink 34.307%):
- **IoU = 0.9661**, 1px-tolerant IoU = 0.9728  (APPROXIMATE comparison: vector is a clean redraw)
- render bbox ink 35.19% vs GT 34.31% -> close
- orientation controls: flipH = 0.9657 (matches GT mirror-X symmetry 0.9959, CORRECT),
  flipV = 0.4468 and rot90 = 0.3732 (both correctly LOW, matching GT which is NOT rotationally
  symmetric: GT rot45 0.3832 / rot90 0.3764).
- ASCII silhouettes of render vs GT match feature-for-feature (outer ring, 4 diagonal lobes, central stem).
This is strong independent evidence the shipped vector is the same design as the source artwork.

## FILE ENCODING CHECK: PASS
BrandMark.tsx and LogoAnimada.jsx are valid UTF-8 (no BOM, no replacement chars, no mojibake);
accented Portuguese comments decode correctly ("Símbolo da marca: a árvore dentro do círculo").
The earlier garbled console output was my PowerShell codepage, not the files.

## CHECK 2 (partial) — production HTML geometry: PASS
Production `next start` on :3111, HTTP 200, 66227 bytes:
`r="792"`=2, `M966 1732`=3, `fill-rule="evenodd"`=2, `#7d8a50`=6, `role="img"`=2, `aria-label="OKSAE"`=2,
`stroke-dasharray`=3, `prefers-reduced-motion`=3, `viewBox="140.5 140.5 1651 1651"`=2, `OKSAE`=10,
`fonts.googleapis.com`=0.  Expectation of >=2 for navbar+footer is met.
NAVBAR ink/contrast portion DEFERRED (task-5 changes exactly that).
FOOTER: independent measurement still pending in the final pass.

## SERVER HYGIENE: GOOD
Every server I started on :3111 was terminated; verified free with no leftover PIDs after each run,
and the user's :3000 dev server (pid 13624) was confirmed still returning HTTP 200 throughout.
:3080 (harness GUI) never touched.

## IMPORTANT SEQUENCING NOTE
While I was measuring, site-integrator rewrote Navbar.tsx (17:08:31) and BrandMark.tsx (17:08:29) for
task-5 and rebuilt at 17:09. My `next start` attempt then failed with "Could not find a production
build" because it raced that rebuild. I am therefore NOT measuring navbar contrast until task-5 is
declared complete — any number now would be invalid.

## STILL TO DO AFTER TASK-5
- measure navbar local contrast from real rendered pixels (median AND 5th-percentile worst case)
- re-measure footer contrast + confirm footer UNCHANGED (expect #7d8a50 on graphite 4.07:1)
- confirm logo geometry/animation/reduced-motion untouched by task-5
- re-run check 1 build AFTER task-5 writes settle
- confirm the user's concurrent edits intact: site.ts brandName == OKSAE, Navbar.tsx CTA removed +
  text sizes present, and not reverted/reformatted by any teammate
- final: 3111 free, :3000 -> 200
