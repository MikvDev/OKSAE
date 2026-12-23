# task-2 VERIFIER READINESS REPORT (logo-verifier)
Generated before task-1 completion. All tooling built, debugged, and validated with positive AND negative controls.

## Environment confirmed
- Node v26.7.0; `require()` of `.dsh-tmp/pngload.js` works; source decodes as 2048x2048, ch=4, bpp=4, stride=8192.
- Headless Edge WORKS: `Microsoft Edge 159.0.4402.78`, `--headless=new --no-sandbox --disable-gpu --user-data-dir=<writable tmp> --screenshot` produces PNGs.
- `.dsh-tmp/verify/` created as my exclusive write scope. `public/logo.svg` was absent at prep time (task-1 in progress).

## GROUND TRUTH (independently re-derived from source PNG alpha; threshold >=128)
- bbox x149..1898, y149..1898 = **1750x1750**, exactly square (dw=0); margins 149 on all four sides.
- center (1023.5, 1023.5) == canvas center.
- ink within bbox = **34.307%** (1050652 px). Normalized 256x256 resample = 34.193%.
- outer radius 874.1..875.2 -> essentially a perfect circle (99.9% uniformity).
- center 17x17 probe = 100% ink -> ink reaches the center (central spindle exists).
- top fully-opaque RGB = 124,137,81 (#7c8951) as stated.

## SYMMETRY ADJUDICATION (independent; resolves brief-vs-lead disagreement)
Self-similarity IoU on the 512-grid normalized mask:
| transform | IoU |
|---|---|
| identity | 1.0000 |
| **mirror about vertical axis (mirrorX)** | **0.9959** |
| mirrorY | 0.4519 |
| rot90 | 0.3764 |
| rot180 | 0.4518 |
| rot45 | 0.3832 |
| rot22.5 | 0.4675 |
| rot11.25 | 0.4453 |
| diagonal mirrors | 0.3766 / 0.3763 |

- Best non-zero rotation over all 5-degree steps: only **0.6457 at 5deg**. Best mirror-axis angle: 175deg (0.6456), i.e. the vertical axis.
- => The mark is **mirror-symmetric about the vertical axis**, and is **NOT 8-fold rotationally symmetric**. task-1's brief claim "Symmetric under 45-degree rotation" is WRONG; lead's correction is CORRECT.
- My measured rot45=0.3832 / rot90=0.3764 / rot180=0.4518 closely match lead's 0.38/0.36/0.43 (minor grid differences).
- Angular autocorrelation peaks at lag 20deg (0.41) and 113deg (0.13) — no clean 45deg period, reinforcing non-rotational structure.
- Ring ink-run counts by radius fraction: 10%->2, 20%->4, 30%->4, 40%->4, 50%->8, 60%->11, 70%->11, 80%->13, 90%->6, 97%->0. The real structure is more intricate than the tidy "8 links + 8 fins" description.

## TOOLING BUILT (all in .dsh-tmp/verify/)
- `gt.js` -> gt.json, gt-mask.pgm, gt-report.txt (ground truth + threshold sweep + ASCII silhouette).
- `gt-symmetry.js` -> gt-symmetry.json (symmetry/orientation/angular analysis).
- `harness.js` -> shot()/binarizeRender()/bboxOf()/normalize()/iouFromGrid()/dilate()/ascii().
- `check1.js` -> real check 1 runner (render logo.svg -> binarize -> crop -> normalize -> IoU vs GT, plus flip/rot90 orientation controls, 1px-tolerant IoU).
- `checks.js` -> checks 2 (stipple regression), 3 (integration on white + graphite #222722 with sage #a4aa91), 4 (BrandMark contract).

## HARNESS VALIDATION (proven before the real artifact)
1. `harness.js` self-test on a throwaway asymmetric probe (circle + bite + detached bar):
   IoU vs analytic GT = **0.9978**; negative control (20px-shifted GT) = **0.7813** -> metric discriminates.
2. `check1.js selftest`:
   - "good" synthetic SVG from GT pixel rects: IoU = **0.9386**, tolIoU = 0.9512 (0.94 is the quantization ceiling for a faithful copy).
   - solid-disc blob negative control: IoU = **0.4347** -> blob clearly rejected.
   - orientation controls: flipV = 0.4379, rot90 = 0.3649 -> flipped/rotated marks score far below a correct one (flipH = 0.9385, consistent with mirror-X symmetry).
   - coverage preserved: render 34.59% vs GT 34.19%.
3. `checks.js` negative control by feeding the KNOWN-BAD attachment as if it were logo.svg:
   - check 2 correctly FAILED it (154 paths vs need <77; 154 elements vs <=60; `#000000`; `<!DOCTYPE>`; `width="2048.000000pt"`; byte-identical to attachment).
   - check 3 correctly FAILED it (coverage 0.13% white / 0.14% graphite vs need >3%; contrast 1.09:1 white).
   - check 4 correctly flagged the provisional BrandMark (missing `focusable="false"`, hardcoded placeholder geometry).
   -> All three checks demonstrably catch a bad artifact; they are not rubber stamps.
4. Bug found and fixed in my own tooling: `ptWidth` regex missed `width="2048.000000pt"`; fixed to `(?:width|height)\s*=\s*"[^"]*pt"`, now reports 2. Re-verified.
5. Tree hygiene: the temporary stand-in `public/logo.svg` used for negative-control testing was REMOVED; `logo.svg` is absent again exactly as before my test. I have not touched `public/logo.svg` or `BrandMark.tsx` as deliverables.

## NOTE ON ONE SPEC DISCREPANCY (for lead)
task-2 says bbox ink coverage "should be in a similar 25-35% range". The SOURCE's actual coverage is **34.31%**, i.e. just above the top of that band. So the source itself sits outside the stated band; I will judge coverage agreement between render and source, not conformance to the 25-35% wording.

## THRESHOLDS I WILL APPLY
- Check 1: PASS if IoU >= 0.80 (lead's guidance), FLAG/borderline 0.70-0.80, FAIL < 0.70; plus orientation controls must score clearly lower than the true orientation; coverage should match source ~34.3% (I will apply generous +/-6pp but report exact numbers).
- Check 2: PASS if materially different from the bad trace (element count sane, <=60 drawables per brief, no #000000, no <image>, no <!DOCTYPE>, no pt width, no href/url refs, <=1 hex color, square numeric viewBox).
- Check 3: PASS if coverage > 3% of bbox AND contrast >= 1.5:1 on BOTH white and graphite #222722 with sage #a4aa91.
- Check 4: PASS if default export, `{ className?: string }` default "", currentColor, no hardcoded hex, aria-hidden="true" (and focusable="false" per brief).

## STATUS: READY. Awaiting task-1 completion. Not polling.
