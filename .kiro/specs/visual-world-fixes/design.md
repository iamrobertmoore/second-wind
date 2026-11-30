# Design: visual world fixes

## Files

```
.kiro/specs/repair-pioneer-pl-225-belt/tasks.md   source of the steps: one source line, one own check per manual step
apps/web/
  lib/step-groups.ts          groupSteps(): turns the spec's lines into drawn panels
  lib/home-case.ts            adds newPartView() and citationLabel()
  lib/figures.ts              the saving without shop or product
  components/DrawingFrame.tsx figure frame: svg plus HTML labels (14px or more)
  components/StepDrawings.tsx the eight authored step drawings
  components/PlatterDrawing.tsx  uses DrawingFrame for its labels
  components/StepPanels.tsx   one panel per group, with drawing, lines, call-out
  components/Inventory.tsx    condensed rows with a citation beside each badge
  components/NavLinks.tsx     client: aria-current from the path
  app/layout.tsx, app/page.tsx, app/globals.css, app/kiro/page.tsx
```

## Step groups

`groupSteps(steps)` reads each line with `splitStep` and gives it a move:

| Panel | Lines (from the spec) | Drawing |
| --- | --- | --- |
| 1 | unplug | unplug |
| 2 | check the plate | none (pure check) |
| 3 | get the part | none (pure check) |
| 4 | dimensions | none (pure check) |
| 5 | dust cover, lift the platter | lift |
| 6 | turn over | turn |
| 7 | belt on the inner rim | rim |
| 8 | thumb through the hole, forefinger from the top | loop |
| 9 | lower the platter | lower |
| 10 | release the belt | release |
| 11 | mat, covers back, plug in, try it, stop if different | plug |

Panel numbers are the group order, so panel 4 is always the dimensions. A line that matches no move becomes its own panel without a drawing, so another repair spec still renders.

The run's citation is read from the first line that has a `Source:` and shown once, above the panels. Panels do not repeat it.

## Drawings

All drawings share one 720 by 440 isometric frame (2:1 dimetric, as `PlatterDrawing`). Ink keylines at 2px, flat fills only: paper, plate gray, sky for holes, brick red for the belt. Each has the same four parts: the prior state in plate gray, the new thing in ink and paper (brick for the belt), a dashed outline at the target, and an arrow. The release drawing has two small scenes: the flat belt with the tick mark, and the twisted belt with the red X mark and the word INCORRECT. The marks are the existing `VerdictMark`, drawn in the SVG by nesting it, so the verdict law keeps one source.

Labels are HTML, not SVG text, so they stay at 14px or more when the drawing shrinks. `DrawingFrame` places each label by percentage over the SVG and draws a leader as an SVG line.

Brick red appears only in `PlatterDrawing`, `StepDrawings`, `Marks` and the INCORRECT rule of the stylesheet.

## Depth

A step card has an offset plate-gray keyline panel behind it, made with a pseudo-element on the list item. It holds no text.

## Home layout

Desktop: the lead column is a flex column. The drawing frame is a keyline panel that takes the remaining height, with the drawing centred in it. The inventory rows are two lines: name with claim, then badge with citation. The footer is one short line.

Narrow (under 60rem): grid areas become lead, check, inventory. The header is one row; the nav shows short labels ("Check", "Kiro") under 40rem. The explainer is one sentence.

## Nav

`NavLinks` is a client component. It reads `usePathname()` and sets `aria-current="page"` on the link whose path equals it. The evidence card has no nav link, so no link is current there.

## Saving line

"A new entry-level belt-drive turntable was listed at GBP 119 on 25 Nov 2026." with the link "Source: docs/sources.md". The link is built from `NEXT_PUBLIC_REPO_URL` when it is set, otherwise it is the relative path. The repository's public address is not recorded anywhere in the repo.

## Tests

- `test/step-groups.test.ts`: grouping of the real spec; every group that is not a pure check has a drawing; panel 4 is the dimensions; one citation for the run; every manual step has its own check and no check repeats.
- `test/home-case.test.ts`: `newPartView` is `fits` with ARP1552 page 6; `citationLabel`.
- `test/figures.test.ts`: the figures agree with `docs/sources.md` without the shop or product.
- `test/visual-world.test.ts`: brick users updated; no banned names in web sources; no ghost class.
- Playwright: as R9.2.
