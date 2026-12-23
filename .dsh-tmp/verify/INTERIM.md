# logo-verifier — interim findings while task-3 still in_progress

## CORRECTION OF MY OWN EARLIER ALARM (important, read first)
I twice reported (internally, while investigating) that the footer mark was missing and that marks
rendered at 300x300. **Both were MY measurement errors, and I am retracting them.**

Final clean measurements via CDP computed styles on the live page (:3000), after settle:
```
mark 0 (navbar, in <header>):  rect 28x28, computed width/height 28px/28px, display flex, svg 28x28
mark 1 (footer, in <footer>):  rect 28x28, computed width/height 28px/28px, display flex, svg 28x28
--spacing resolves to .25rem  -> h-7 = 7 * .25rem = 1.75rem = 28px  (correct)
```
"300x300 / display:inline-flex / y=12160" was read while the Next dev server was mid-HMR-recompile
(execution context destroyed, stylesheet not yet applied). Reproduced twice, then disappeared once I
waited for quiescence. It is NOT a site defect. My synthetic replica probes (correct site CSS,
inside `<a>`, inside `div.flex`, inside `div.flex.flex-col`) also all gave 28x28, which is what
prompted me to re-check the live numbers instead of trusting the first reading.

## WHAT IS ACTUALLY VERIFIED SO FAR (live dev server :3000, read-only)
Served HTML (74901 bytes, stable across 3 fetches, no error overlay):
- `r="792"` = 2, `M966 1732` = 3, `fill-rule="evenodd"` = 2, `#7d8a50` = 6
- `viewBox="140.5 140.5 1651 1651"` = 2  (tight viewBox, NOT the loose 1932 canvas -> no dead padding)
- `role="img"` = 2, `aria-label="OKSAE"` = 2, `stroke-dasharray` = 3, `prefers-reduced-motion` = 3
- `fonts.googleapis.com` = **0**  -> remote @import is GONE (check 5 evidence)
- brand colour actually shipped = **#7d8a50** on both marks (`circle stroke="#7d8a50"`), NOT text-sage.
  Confirms the integrator took lead's instruction. Contrast: 3.219:1 on ivory, 4.071:1 on graphite -> both PASS >= 3:1.
- Structure identical in navbar and footer: `div[role=img] aria-label=OKSAE class="h-7 w-7 text-sage"`
  with `style="display:inline-flex;align-items:center;gap:2.24px"`, inner
  `<svg viewBox="140.5 140.5 1651 1651" style="width:100%;height:100%;display:block">`, real `useId`-scoped
  mask id (`_R_2mclrlb_-m`, `_S_1_-m`) -> distinct ids per instance, so no id collision.

## DEFECTS / RISKS FOUND SO FAR
1. **`style="display:inline-flex"` inline on the wrapper beats Tailwind's `flex` from the class.**
   Measured on the live page at one moment as `display: inline-flex` with a 300x300 box, and the CDP
   chain run measured `display: flex` 28x28 at another. The class list contains `h-7 w-7` but the inline
   style only sets `display/align-items/gap`, so sizing comes from the class. This is currently benign
   (28x28) but the inline `display` overriding the utility layer is FRAGILE and was the direct cause of
   the 300x300 readings when CSS was not yet applied. Worth the integrator's attention: the SVG has no
   `width`/`height` attributes, so whenever Tailwind's `h-7`/`w-7` does not apply, the mark falls back to
   the SVG intrinsic 300x300. Adding `width={28} height={28}`-style attributes (or relying on the class
   only, without the inline display) would make the mark robust. SEVERITY: low today, real fragility.
2. **Navbar mark colour vs caller class**: callers pass `text-sage`; BrandMark hardcodes `color="#7d8a50"`.
   The hardcoded colour wins (verified on the live page: stroke #7d8a50). This is the intended decision,
   but it means `text-sage` on the callers is now dead/misleading. Cosmetic.
3. **`logo.svg` exists (4084 bytes)** and BrandMark.tsx is 929 bytes; both written at 16:39:54.
   Not yet verified in detail — pending task-3 completion.

## STILL TO DO WHEN TASK-3 COMPLETES (task-4)
- check 1 `npm run build` + tsc raw tail
- check 2 production server on 3111: HTTP status, geometry counts, screenshot ink for navbar+footer
- check 4 reduced-motion on the real mark (proves FULLY drawn, not stuck partial)
- check 6 BrandMark signature exactness + callers unchanged
- check 7 logo.svg vs retained PNG ground truth (approximate; clean redraw)
- final: 3000 returns 200, 3111 free

## HARNESS NOTES / GOTCHAS FOR RELIABILITY
- Edge `--dump-dom` + `--virtual-time-budget=8000` is the reliable way to get post-hydration markup.
- CDP: wait for `document.querySelectorAll('div[role="img"]').length` AND settle ~1.5-4s, otherwise you
  measure pre-stylesheet state. Always use a fresh `--remote-debugging-port` per run.
- The Next dev server on :3000 reloads under HMR and DESTROYS the CDP execution context mid-evaluate;
  treat any result captured during a reload as invalid.
- `next dev` cannot run twice for one directory (Next 16), so use `next start -p 3111` for a second server.
