# task-4 VERIFIER PREPARATION STATUS (logo-verifier)

## CRITICAL ENVIRONMENT FINDING — PLEASE READ (coordination risk)
There is a `next dev` server ALREADY RUNNING on port 3000 for this repo, pid 13624, BUILD_ID-era dev
(`.next/dev`). Its ancestor chain is `bash.exe -> bash.exe -> npm run dev` and it is NOT owned by me or
(so far as I can tell) by any teammate in this session. Separately, a process running `npx eslint src` in
this same directory appeared during my recon (pid 29156 -> 21216).

IMPLICATION: someone outside our team is actively working in C:\Users\ResTIC55\Documents\OKSAE.
- I have NOT killed it and will not. It may be the user's own dev server.
- Next.js 16 REFUSES to start a second `next dev` for the same directory: it aborts with
  "Another next dev server is already running. Local: http://localhost:3000, PID: 13624".
  So `npm run dev` on another port is NOT possible while that server lives.
- WORKAROUND I PROVED: `npm run start -p 3111` (production server) works fine alongside it. Pipeline verified.
- Port 3080 (harness GUI, pid 28244) untouched, as instructed.

## REAL-PAGE PIPELINE: PROVEN WORKING
`page.js` exports startServer/stopServer/get/edgeShot/countGeometry/analyzeRegion/portInUse/killTree.
Verified end to end on the current (pre-integration) site:
- `startServer({mode:'start', port:3111})` -> up in ~9s, HTTP 200, HTML fetched (42588 then 66444 bytes across runs).
- headless Edge screenshot of the live page captured.
- geometry counter runs on real served HTML (correctly reported 0 logo geometry pre-integration; 20 `<svg>` tags).
- Refuses to use port 3080 and refuses to start on an occupied port (guard in code).
- KILL CLEANUP BUG FOUND AND FIXED: killing the npm wrapper orphaned the real `next start` grandchild
  (pid 26496 kept listening on 3111). Fixed by also sweeping the port's OwningProcess in a bounded loop.
  Re-verified: port 3111 free after kill, AND the user's server on 3000 still returns 200 afterwards.
  I cleaned up the orphan I created.

## REDUCED-MOTION EMULATION: WORKS (lead asked explicitly)
`--force-prefers-reduced-motion` is supported by this Edge build and is genuinely discriminating.
Throwaway test (element starts at translateX(-500px), animates to 0, media query pins it to 0):
- default motion: ink=0, xRange=none  -> bar still offscreen (animation running)
- --force-prefers-reduced-motion: ink=40000, xRange=0..199 -> bar pinned visible (fallback applied)
So I can prove for the real mark that under reduced motion it is FULLY drawn and not stuck partially
drawn. I will render the live page both ways and compare ink coverage of the logo region.

## CONTRAST (precomputed, all four pairs requested, plus extras)
3:1 threshold = WCAG SC 1.4.11 non-text/large graphic.
- #7d8a50 on #f1eee5 ivory : 3.219:1  PASS
- #7d8a50 on #222722 graphite: 4.071:1 PASS
- #a4aa91 sage on #f1eee5  : 2.072:1  *** FAIL ***
- #a4aa91 sage on #222722  : 6.325:1  PASS
- #7d8a50 on white         : 3.735:1  PASS
- #a4aa91 on white         : 2.403:1  *** FAIL ***
Headline: sage FAILS on ivory (2.07:1). If existing callers' `text-sage` wins, the navbar mark on the
ivory page is below threshold -> the "invisible on one background" defect. Neither color reaches 4.5:1
(normal text), so a small wordmark needs separate scrutiny.

## AUTHORITATIVE GEOMETRY FACTS (extracted from the user's LogoAnimada.jsx)
- TREE path bbox 200..1732; 429 coordinate pairs; 14 FLOW subpaths; 3791 chars.
- circle r=792 strokeWidth=67 -> ring outer 825.5, inner 758.5; ring outer bbox = "140.5 140.5 1651 1651".
- Full "0 0 1932 1932" viewBox in a fixed-size box wastes 27.0% of box area (ring spans 85.5% of canvas).
  I will explicitly test whether shipped BrandMark suffers this dead padding (task-3 warns of it).
- Attachment still CONTAINS the remote `@import url("https://fonts.googleapis.com/...")` (task-3 must remove it).

## HARness STILL RETAINED FOR CHECK 7
gt.json / gt-mask.pgm / gt-symmetry.json + check1.js (IoU vs PNG ground truth).
Reference: bbox 1750x1750, ink 34.31%, mirrorX 0.9959, rot45 0.3832 (NOT rotationally symmetric).
I will report the vector-vs-PNG agreement as APPROXIMATE (clean redraw, not a trace), per task-4.

## STATUS: READY. Not claiming task-4. Standing by for lead's "task-3 complete" message.
