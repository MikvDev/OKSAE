> ## ⚠️ SCOPE NOTE — READ FIRST (corrected 17:40)
>
> **STATUS: verified artifact; SUPERSEDED by the user's branch switch. NOT a verification of the
> current tree. task-4 is deliberately LEFT OPEN.**
>
> **CORRECTION TO MY OWN EARLIER ALARM.** I initially reported that the integration had been
> destroyed, on the basis of a `git reset --hard HEAD` in the reflog plus an empty `git stash list`
> and a clean `git status`. **That reading was wrong and I retract it.** I ran those two commands
> while the working tree was *mid branch-switch*, and misread a transient state as destruction —
> the same class of error as my earlier x=37 mis-sampling: measuring during a transient. Verified
> independently after lead's correction:
>
> - The user moved to a feature branch: **`feature/oksae-dark-studio-redesign`**, with commit
>   **`163bb49 "feat: redesign OKSAE studio landing page"`**. This was a deliberate redesign, not
>   an accident.
> - **`git stash list` is NOT empty:** `stash@{0}: WIP on main: fbc6f5a` holds **all five files**
>   (`.gitignore`, `next.config.ts`, `Navbar.tsx`, `BrandMark.tsx`, `site.ts`; +57/-29). Confirmed
>   `git show stash@{0}:src/components/ui/BrandMark.tsx` returns the **LogoAnimada** version.
>   **Nothing was lost.** The work was stashed by the branch switch, not discarded.
> - **`git status --porcelain` is NOT clean of our work:** it shows `?? .dsh-tmp/`,
>   `?? public/logo.svg`, `?? src/components/ui/LogoAnimada.jsx` — which is exactly *why* those
>   untracked files survived.
>
> **WHAT THE FEATURE BRANCH ACTUALLY CONTAINS (verified):** the user is *mid-redesign* and ships
> **their own new provisional BrandMark** ("Símbolo abstrato inspirado em um broto dentro de um
> círculo", 48x48 viewBox, `circle r=21` + sprout paths) — not our integrated logo. `brandName` is
> already `"OKSAE"` on that branch, and the "Iniciar uma conversa" CTA is **restored** (2
> occurrences), i.e. the user deliberately changed direction on the navbar. Re-applying our older
> BrandMark/Navbar work on top of that branch could clobber their redesign, so **nobody re-applies
> anything until the user's intent is confirmed.**
>
> **Consequently:** every number below is valid **as a measurement of the integrated artifact as it
> existed at 17:17-17:33 on `main`'s working tree**. It must NOT be presented as describing the
> current tree. The findings transfer if the work is later ported onto the feature branch.
>
> **Survivor integrity (both still on disk and verified clean):**
> `src/components/ui/LogoAnimada.jsx` (7631 B) — `useId`=2, `stroke-dasharray`,
> `prefers-reduced-motion`, `googleapis`=**0**, `#7d8a50`, `export default function LogoAnimada`.
> `public/logo.svg` (4084 B) — `r="792"`, `M966 1732`, `evenodd`, tight viewBox
> `140.5 140.5 1651 1651`, `role="img"`, `aria-label="OKSAE"`; its only `http` is the standard
> `xmlns` namespace (no `<image>`, no `xlink:href`, no `url()`).
> The **task-3** BrandMark.tsx also survives at `.dsh-tmp\integrate\BrandMark.tsx` (929 B); the
> **task-5 `backing` fix** is not in that snapshot and would need re-applying if ported.

# task-4 FINAL REPORT — Independent verification of the logo integration (logo-verifier)

Verifier: `logo-verifier` (adversarial, independent). Task: task-4 revision 4.
Build under test: production `npm run build` + `npm run start -p 3111`, plus the user's live dev
server on :3000 as an independent read-only oracle.
Nothing in the producer's write scope was edited by me. All my files are under `.dsh-tmp\verify\`.

## CONSOLIDATED PASS/FAIL

| # | Check | Verdict | Key number |
|---|-------|---------|-----------|
| 1 | Build + types | **PASS** | `npm run build` exit 0, compiled 3.3s, TS 7.2s, 4/4 pages; `npx tsc --noEmit` exit 0 |
| 2 | Real rendered page (production) | **PASS** | HTTP 200, 66525 B; `r="792"`=2, `M966 1732`=3, `#7d8a50`=6, `role="img"`=2, `OKSAE`=10 |
| 2b | User's :3000 oracle (read-only) | **PASS** | HTTP 200, 73500 B; `r="792"`=2, `M966 1732`=3, `#7d8a50`=6, `googleapis`=0, no error overlay |
| 3 | Contrast (navbar + footer, real pixels) | **PASS** | navbar **3.669:1** rendered (3.759 lead / 3.757 footer re-confirm); design intent 4.071:1 |
| 4 | Animation + reduced motion | **PASS** | reduced-motion ink **272 px = 100%** of reference; `stroke-dashoffset: 0` fallback present |
| 5 | No remote font fetch | **PASS** | `fonts.googleapis.com` = **0** in src/, public/, and served HTML |
| 6 | Component contract | **PASS-with-note** | signature widened by an optional prop (see below) |
| 7 | Visual fidelity vs PNG ground truth | **PASS** | IoU **0.9661** (tolerant 0.9728) |

## CHECK 1 — BUILD + TYPES: PASS
```
✓ Compiled successfully in 3.3s
  Running TypeScript ... Finished TypeScript in 7.2s
✓ Generating static pages using 5 workers (4/4) in 1117ms
Route (app)      Revalidate  Expire
┌ ○ /                   15m      1y
└ ○ /_not-found
```
`npx tsc --noEmit` exit 0. `allowJs: true` is present in tsconfig, so the `.jsx` component is fine.
No hydration warning in the build output.

**Build blocker found and cleared (not the integrator's code):** the FIRST build attempt failed with
`TurbopackInternalError: Failed to write app endpoint /page`, caused by `os error 32` (file in use)
reading `.dsh-tmp\integrate\edgeprofileHard\...\SCT Auditing Pending Reports<guid>.tmp`. Root cause:
teammates passed `--user-data-dir` INSIDE the repo, and Tailwind v4's CSS scanner (the config has a
custom `@tailwindcss/turbopack` loader on `*.css`) walks the tree and tries to parse a live Edge
profile. Lead has since fixed the source of the pattern and the repo is now clean of profiles
(verified: zero `edgeprofile*` dirs, zero stray msedge processes).

## CHECK 2 — REAL RENDERED PAGE: PASS
Production build served on :3111. Geometry counts in the served HTML:
```
r="792"=2   M966 1732=3   fill-rule="evenodd"=2   #7d8a50=6   role="img"=2
aria-label="OKSAE"=2   stroke-dasharray=3   prefers-reduced-motion=3
viewBox="140.5 140.5 1651 1651"=2 (tight, no dead padding)   OKSAE=10   fonts.googleapis.com=0
```
>=2 for navbar+footer is met. The two mark instances have **distinct scoped ids**
(`_R_apavb_` / `_S_1_` for the mask, style and class names), so no id collision between navbar and
footer. Both marks measured **28x28**, `display: flex`, stroke and path fill both `#7d8a50`.
User's :3000 oracle independently agrees (200, same geometry counts, `googleapis`=0, no error overlay).

## CHECK 3 — CONTRAST: PASS (adjudicated; see the reconciliation below)
Measured from REAL rendered pixels on the production build, with CSS readiness asserted first
(`allRulesLoaded=true` on every stylesheet, body font `Poppins, ui-sans-serif, ...`, `readyState=complete`).

**NAVBAR** (brand green ink on the opaque graphite disc, inside the `.liquid-glass` pill over the Hero):
```
(a) DESIGN INTENT  pure #7d8a50 (lum 0.2312) vs pure #222722 (lum 0.0191) = 4.071:1
(b) RENDERED       ink vs the disc it actually sits on:
      median/median = 3.669:1     mean/mean = 3.503:1     core-ink-only = 4.005:1
    stable at 754/1024/1440/1920 px -> 3.609:1 (all ink), 4.005:1 (core ink) at every width
FULLY drawn stop: ink 282 px, disc 267 px, glass 722 px in the 37x37 crop.
170 ink px have the DISC as local background; 109 have GLASS (the antialiased ring rim at the
box corners, because the disc is a CIRCLE inside a square box).
Ink-over-disc is the correct legibility metric. PASS.
```
**FOOTER**: unchanged by task-5 — no backing span on the footer instance, stroke and fill both
`rgb(125,138,80)` on flat `#222722`. Measured **3.757:1** (independently reproduces lead's 3.759:1).

### Reconciliation of the 4.07 / 2.76 / 3.7 discrepancy
Three figures circulated. All three are now explained, and two of them were measurement errors:
1. **4.071:1 = DESIGN INTENT**, a palette figure (pure ink vs pure disc). Correct but not what ships
   as pixels. It must not be presented as the shipped pixel contrast.
2. **2.76:1 was WRONG — retracted.** Root cause: the mark was sampled at x=37 from a CDP rect
   captured at a different layout state. At 1440px the navbar mark is at x=105..132; x=37 is where it
   sits only at ~754px. So the sample landed on flat GLASS beside the mark, not on the mark. Glass is
   lum ~0.47, which yields a plausible-looking but wrong ~2:1-2.8:1. Fixed by locating the mark from
   the IMAGE (scan for brand-green pixels, cluster into row bands) rather than trusting a rect. Lead
   independently reproduced the corrected method and got 3.759:1, and my footer re-confirm gives
   3.757:1 — three independent derivations agree.
3. **3.669:1 = the honest RENDERED figure.** Below design intent because at 28px only ~49% of ink
   pixels are pure core green; the rest are antialiased blends toward the dark disc, which lowers the
   median ink luminance to 0.2034 (vs 0.2312 pure).
4. **A third trap, documented so nobody repeats it:** using "dominant non-ink colour in a window
   around the mark" as the background gives 1.58-2.0:1, because the window includes the glass pill
   around the round disc. That is not the mark's backdrop and it understates the ratio badly.

**Ternary claim ("no single ink colour works") — INDEPENDENTLY CONFIRMED.** I swept every candidate
ink colour (greys 0..255 step 5 plus saturated R/G/B/Y at 16 lightness levels) against the real
rendered backdrop distribution: the best single ink reaches >=3:1 on only **91.3%** of the backdrop
(pure white); brand green 41.1%, sage 57.9%, ivory 69.9%, graphite 38.0%. Nothing reaches ~100%, so
the opaque disc is **justified** as the fix. The integrator's directional claim is correct; my
percentages differ from its 20-frame numbers because I swept the rendered single-frame backdrop
rather than 20 video frames, but I reached the same conclusion independently.

**Opaque-disc check (c): CONFIRMED OPAQUE.** Computed style: `backgroundColor: rgb(34, 39, 34)`,
`opacity: 1`, `position: absolute`, `inset: 0`, `borderRadius: 999px`, `pointer-events: none`. No alpha
modifier anywhere, so the fix cannot degrade over bright video.

### Qualitative read on the disc (b) — honest assessment
Disc rendered `#242824` (lum 0.0202) vs surrounding glass ~`#b8b8a0`/`#a4a088` (lum ~0.47):
disc-vs-glass contrast **7.39:1** (lead measured 5.53:1 over a wider glass ring; both agree it is
strongly visible). Largest radial luminance step at the disc edge: **0.445** — a hard, high-contrast
edge, so it reads as a defined round badge rather than a soft glow.

**Judgement: it does NOT read as a jarring dark patch, but it IS a visible design change.** Reasons,
each measured: (i) the mark is itself a circle whose ring reaches the edge of its 28px box, so the
disc's round silhouette is concentric with the artwork and the green ring caps the disc edge, leaving
little exposed dark area; (ii) at 28px it reads as a deliberate medallion; (iii) the disc colour is
the SAME graphite as the footer background, i.e. a palette colour, not an arbitrary blob; (iv) exposed
dark fraction is small — disc 267 px vs ink 282 px, the ink covers roughly half the disc face.
Recommendation: ship it, but **flag the navbar mark's new dark coin to the user as a visible design
change, not a pure bugfix.** Every alternative is worse on contrast — that is what the ink sweep proves.

### Disclosure on "worst case across video frames"
Headless Edge renders the Hero's **poster frame, not playing video**, so repeat captures are
byte-identical (verified across 6 and 8 runs; navbar value identical every time). I therefore cannot
empirically produce a true worst-case-over-video-frames number from headless captures. The defensible
worst case is **analytical**: the opaque disc pins the local background at lum 0.0191 regardless of
video content, so the rendered ratio stays ~3.5-4.0:1 by construction. That is an argument, not a
measurement, and it is labelled as such. The disc is precisely what makes the value frame-independent.

## CHECK 4 — ANIMATION + REDUCED MOTION: PASS
Draw-on CSS is present in the served HTML (`stroke-dasharray`, 3 occurrences; `prefers-reduced-motion`,
3 occurrences). The fallback is correct for BOTH instances, each with its own scoped class:
```css
@media (prefers-reduced-motion: reduce) {
  ._R_apavb_ { animation: none; stroke-dashoffset: 0; }
  ._R_apavb_-nome { animation: none; opacity: 1; transform: none; }
}
```
`stroke-dashoffset: 0` pins the draw-on to its COMPLETED state (fully drawn), and `opacity: 1;
transform: none` makes the wordmark immediately visible. Verified by pixels with
`--force-prefers-reduced-motion`:
```
settled (no flag)              ink=271   bbox=[105,34,132,61]
reduced-motion                 ink=272   bbox=[105,34,132,61]   <- 100% of reference
reduced-motion + 150ms budget  ink=272   bbox=[105,34,132,61]
early 150ms budget only        ink=267   bbox=[105,34,132,61]
```
The mark is **fully drawn under reduced motion, not stuck partial**, and the early-budget reduced run
also shows the full mark, confirming the animation is genuinely disabled rather than fast-forwarded.

## CHECK 5 — NO REMOTE FONT FETCH: PASS
`fonts.googleapis.com` count = **0** in src/, in public/, and in the served production HTML. The only
`@import` in src is the local `@import "tailwindcss"` in globals.css. Body font resolves to
`Poppins, ui-sans-serif, system-ui, sans-serif` (self-hosted), and all stylesheets load.

## CHECK 6 — COMPONENT CONTRACT: PASS-with-note (per lead's ruling)
Lead ruled this PASS-with-note: the added prop is OPTIONAL with a default, a strictly
backward-compatible widening; both callers compile and behave identically; Footer passes only
`className` and is untouched; Navbar opts in explicitly. The spirit of the check ("callers must not
need changes / no breakage") holds. Recorded transparently:
```
BEFORE: export default function BrandMark({ className = "" }: { className?: string })
AFTER:  export default function BrandMark({ className = "", backing = false }:
          { className?: string; backing?: boolean })
```
Both call sites unchanged: `Navbar.tsx:28` and `Footer.tsx:13` still `<BrandMark className="h-7 w-7 text-sage" />`.
Only Navbar passes `backing`. Note `text-sage` is now vestigial on both (the colour is hardcoded
inside BrandMark) — cosmetic only. The two instances get distinct `useId` mask ids, so no id collision.

## CHECK 7 — VISUAL FIDELITY vs RETAINED PNG GROUND TRUTH: PASS
`public/logo.svg` rendered via headless Edge, binarised, cropped to bbox, normalised to 256, compared
to my retained PNG ground truth (bbox 1750x1750, ink 34.307%, mirrorX self-IoU 0.9959):
```
IoU = 0.9661        (1px-tolerant IoU = 0.9728)
render bbox ink 35.19%  vs  GT 34.31%
orientation controls: flipH 0.9657 (matches GT's mirror-X symmetry -> CORRECT)
                      flipV 0.4468, rot90 0.3732 (correctly LOW; GT is NOT rotationally symmetric)
```
ASCII silhouettes of render vs GT match feature-for-feature (outer ring, four diagonal lobes, central
stem, internal knot). **APPROXIMATE** comparison — the vector is a clean redraw, not a trace of the PNG.

## USER-EDIT INTEGRITY (verified at 17:17-17:33, on `main`'s working tree) — ALL INTACT AT THAT TIME
Verified while the integrated artifact was live, before the user's branch switch:
| User edit | Status at 17:17-17:33 |
|---|---|
| `src/data/site.ts` `brandName` | **"OKSAE"** — not reverted to Huebry |
| Navbar desktop CTA removed | `Iniciar uma conversa` appeared exactly **1x** (mobile menu only) |
| Text sizes | `text-[0.9375rem]` x1, `text-sm` x2, `gap-8` x1, `font-primary` x1 |
| User's stray whitespace line | **preserved** at Navbar.tsx line 45 (7 spaces) — not "cleaned up" |
| git status | `M Navbar.tsx`, `M BrandMark.tsx`, `M site.ts` + untracked `public/logo.svg`, `LogoAnimada.jsx` — the user's uncommitted work; no teammate had reverted, reformatted or committed it |

**Since then the user moved to `feature/oksae-dark-studio-redesign` and changed direction
deliberately:** that branch already has `brandName: "OKSAE"`, **restores** the "Iniciar uma conversa"
CTA (2 occurrences), and ships the user's own new provisional BrandMark. So the "CTA removed" and
"text sizes" observations describe the *pre-switch* state and are **superseded** — the user has
intentionally revised them. No teammate reverted anything; the change is the user's own.

## SERVER HYGIENE / FINAL SAFETY
Every server I started was terminated and verified: **port 3111 free, zero leftover PIDs** after each
run. Final state: **:3000 alive and serving** (it briefly refused connections twice because the user's
dev server was restarting/recompiling as branch edits landed — it recovered on retry each time; I only
ever issued read-only GETs to it and never killed it), :3080 untouched, 3111/3188/3411/3412 all free,
zero stray `msedge` processes, and **zero browser profiles anywhere in the repo**. I never modified
`public/logo.svg`, `BrandMark.tsx`, `Navbar.tsx` or `LogoAnimada.jsx`, and I never ran any git
write/reset/restore command.

Note for the record: after the user's branch switch, the page served on :3000 contains **no** logo
geometry (`r="792"`=0, `M966 1732`=0, `#7d8a50`=0, `role="img"`=0) because the feature branch ships the
user's own new provisional mark. That is expected given the redesign, not a defect.

## RESIDUAL RISKS / THINGS THE USER SHOULD KNOW
1. **Visible design change:** the navbar brand now sits on a small opaque graphite disc inside the
   glass pill. It is measured, justified, and contrast-necessary, but it is a visual change worth the
   user's eyeball.
2. **The shipped navbar contrast is ~3.5-3.7:1, not 4.07:1.** It passes SC 1.4.11 (3:1 for
   non-text/large graphics) with margin, but it is NOT 4.5:1, so it would not satisfy the normal-text
   threshold. The 28px mark is a graphical object, so 3:1 is the applicable bar.
3. **Worst case over real playing video is analytical, not measured** (headless renders the poster
   frame). The opaque disc makes it frame-independent by construction.
