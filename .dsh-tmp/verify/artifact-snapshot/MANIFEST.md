# Artifact snapshot manifest — integrated logo work (preserved by logo-verifier)

Purpose: the user moved to `feature/oksae-dark-studio-redesign` and the integrated logo work now
lives only in a git stash and teammates' scratch dirs, which could be cleaned up or pruned. This
directory holds **verbatim copies** of every recoverable piece so a future port does not depend on
volatile locations. I preserved these; I did not modify the producers' files.

Snapshotted: ~17:52, 2026-12-23.

## Sources of truth (original locations)
- git stash: `stash@{0}: WIP on main: fbc6f5a` in `C:\Users\ResTIC55\Documents\OKSAE`
- integrator scratch: `.dsh-tmp\integrate\`
- surviving untracked files: `src\components\ui\LogoAnimada.jsx`, `public\logo.svg`

## Contents

| File | Origin | Bytes | Notes |
|---|---|---|---|
| `BrandMark.stash.tsx` | `git show stash@{0}:src/components/ui/BrandMark.tsx` | 3830 | **The complete task-3 + task-5 version.** Has `backing = false` / `backing?: boolean`, renders a `pointer-events-none absolute inset-0 rounded-full bg-graphite` span behind the mark. This is the version I verified at 3.669:1. |
| `Navbar.stash.tsx` | `git show stash@{0}:src/components/layout/Navbar.tsx` | 6336 | Includes the `<BrandMark ... backing />` call site and the user's removed-CTA + text-size edits as they stood pre-branch-switch. |
| `site.stash.ts` | `git show stash@{0}:src/data/site.ts` | 1616 | Has `brandName: "OKSAE"`. Note the feature branch ALSO already has `brandName: "OKSAE"`, so this edit is preserved there independently. |
| `BrandMark.task3.tsx` | `.dsh-tmp\integrate\BrandMark.tsx` | 929 | The task-3 version WITHOUT `backing` (pre-task-5). Kept only for diffing; prefer the stash version. |
| `LogoAnimada.jsx` | `src\components\ui\LogoAnimada.jsx` (on disk now) | 7631 | The real logo component. Verified: `useId`=2, `stroke-dasharray`, `prefers-reduced-motion`, `googleapis`=**0**, `#7d8a50`. |
| `logo.svg` | `public\logo.svg` (on disk now) | 4084 | Standalone static mark. Verified: `r="792"`, `M966 1732`, `fill-rule="evenodd"`, tight viewBox `140.5 140.5 1651 1651`, `role="img"`, `aria-label="OKSAE"`, no `<image>`, no `xlink:href`, no `url()`, and its only `http` is the standard `xmlns` namespace. |

## Important caveat before porting
The feature branch is a **deliberate redesign** that ships its **own new provisional BrandMark**
("Símbolo abstrato inspirado em um broto dentro de um círculo", 48x48 viewBox, `circle r=21` + sprout
paths) and **restores** the "Iniciar uma conversa" CTA. Porting these snapshots on top of that branch
would replace the user's own in-progress identity work. **Do not port without the user's explicit
confirmation of intent.**

## How to restore (ONLY after the user confirms)
```
git checkout feature/oksae-dark-studio-redesign
cp .dsh-tmp/verify/artifact-snapshot/LogoAnimada.jsx  src/components/ui/LogoAnimada.jsx
cp .dsh-tmp/verify/artifact-snapshot/BrandMark.stash.tsx src/components/ui/BrandMark.tsx
cp .dsh-tmp/verify/artifact-snapshot/logo.svg          public/logo.svg
# Navbar.tsx and site.ts must be MERGED, not overwritten: the feature branch has newer
# intentional changes (CTA restored, its own redesign) that must not be clobbered.
```
Then re-verify: `npm run build`, `npx tsc --noEmit`, and re-run the harness in `.dsh-tmp\verify\`
(the numbers in `TASK4-FINAL-REPORT.md` give a baseline to diff against — navbar rendered
3.669:1, footer 3.757:1, design intent 4.071:1, IoU 0.9661).
