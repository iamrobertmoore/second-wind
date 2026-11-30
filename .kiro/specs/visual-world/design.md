# Design: visual world

## Files

```
apps/web/
  public/fonts/archivo-latin.woff2, archivo-latin-ext.woff2   self-hosted Archivo (variable)
  public/grid.svg                 the module grid tile for the page ground
  app/globals.css                 the only stylesheet: tokens, world, components, states
  app/layout.tsx                  shell: wordmark, nav, font preload
  app/page.tsx                    home: first viewport, steps, check, figures, Kiro path
  app/repairs/[case]/page.tsx     evidence card as inventory plus numbered sections
  app/check/page.tsx              check page in a call-out
  app/kiro/page.tsx               judge path as step panels
  components/Marks.tsx            authored SVG icons: verdict marks, arrow, belt, warning
  components/Evidence.tsx         Badge (verdict law), CitationLine, CheckList, VerdictPanel
  components/PlatterDrawing.tsx   isometric line drawing of the upturned platter
  components/Inventory.tsx        PARTS FOR THIS REPAIR panel
  components/LiveCheck.tsx        client: the home check call-out
  components/StepPanels.tsx       numbered step panels with the ghosted previous step
  lib/spec-steps.ts               adds splitStep(): number, text, citation, check line
  lib/home-case.ts                the hero case's view and the serialisable live-check input
```

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--sky` | #AEE1FF | page ground |
| `--grid` | #8CCBF2 | module grid lines (in `grid.svg`) |
| `--ink` | #111111 | keylines, text |
| `--ink-2` | #2E4457 | secondary text, a dark blue tint of the ink (7.2:1 on sky, 10:1 on white) |
| `--paper` | #FFFFFF | call-outs |
| `--brick` | #E53935 | the new part only |
| `--yellow` | #FFCD00 | inventory panel, unknown mark |
| `--plate` | #D9D9D9 | ghosted steps, skipped mark |
| `--accent` | #147BD1 | buttons, focus ring, link underline, fits mark |
| `--accent-ink` | #0A4F96 | link text (5.8:1 on sky, 8.2:1 on white, 5.4:1 on yellow) |

Contrast notes: white on `--accent` is 4.4:1, so button labels are bold and at least 19px (large text, 3:1). Brick red on white is 4.2:1, so the word INCORRECT is set in ink beside the red mark, never in red. Marks are graphics: each sits in a 2px ink keyline, so each meets 3:1 against its ground.

## Verdict law

`Badge` is the only component that draws a verdict. It renders an inline SVG mark in a keyline square plus an uppercase word, and a visually hidden plain phrase:

| Result | Fill | Symbol | Word | Spoken |
| --- | --- | --- | --- | --- |
| fits | accent | white tick | FITS | fits |
| does_not_fit | brick | white X | INCORRECT | does not fit |
| unknown | yellow | ink question mark (drawn paths) | UNKNOWN | unknown |
| skipped | plate | ink dash | SKIPPED | skipped |

The stylesheet uses those fills on nothing else that carries a tick, X, question mark or dash. Warnings use an ink keyline and an ink warning-triangle icon.

`VerdictPanel` adds one line when the verdict is unknown because the variant is unknown: "The variant is not known yet. Photograph the rating plate on the back of the device."

## Type

`@font-face` for Archivo with `font-weight: 100 900`, `font-display: swap`, and the latin and latin-ext unicode ranges. The latin file is preloaded. Numerals: weight 900, `font-size: clamp(3.5rem, 9vw, 6rem)`, `letter-spacing: -0.04em`, tabular. Body: 1.0625rem, line height 1.55, prose capped at `70ch`.

## Home layout

Desktop (from 60rem): a 3-column grid. The left two columns hold the numeral, headline, explainer and drawing. The right column holds the inventory panel and, below it, the live check call-out. Below 60rem everything stacks in reading order: numeral and headline, drawing, inventory, live check.

Below the fold, in order: the repair steps (from `tasks.md`), the planned check, why it matters (figures with sources), the evidence links, and the Kiro path.

## The drawing

Inline SVG, `viewBox 0 0 720 440`, 2:1 dimetric. Strokes carry the form: 2px ink keylines, paper and plate fills for faces, no gradients. Parts: the upturned platter (outer rim, inner wall, the drive rim on the underside, the spindle hole), a partial plinth with the motor pulley and the spindle, the belt as an ink-keyed brick-red band lifted above the drive rim, and a dashed ink arrow from the belt to the pulley. `role="img"` with a title and a description.

Motion: the belt group has the class `belt-drop`. Under `prefers-reduced-motion: no-preference` it runs one 700ms ease-out animation from a translate back along the arrow's line to rest. The start frame is fully visible (no opacity change). With reduced motion, or with no CSS animation support, the belt sits at rest.

## Live check

`LiveCheck` is a client component. It receives plain JSON from the server page: the registry device, the case's plate evidence and the candidate claims. In the browser it calls `toRulesDevice`, `resolveVariant` and `decide`, the same code the evidence card uses.

- A radio group: each case candidate, plus "Type a part". Choosing "Type a part" shows a text field for the model or part number the listing claims. Each comma-separated value is passed as both a claimed model and a claimed part number, and the identity rule reports which one matched.
- A second choice: "Use the plate on this unit (type WB, inferred)" or "My plate has not been read yet". The second runs `resolveVariant` with no evidence, so the verdict is unknown and says to photograph the plate.
- Empty state: no candidate chosen, or "Type a part" with an empty field. It shows a short prompt, not a verdict.
- Error state: `decide` is wrapped in try/catch. A thrown error shows "The check could not run" with a plain retry hint, never a verdict.
- The result region is `aria-live="polite"`. The verdict and every check with its citation come from `VerdictPanel`.

The candidate list for the inventory and the live check comes from `buildCaseView`, so the home page, the evidence card and the tests agree.

## Step panels

`splitStep(text)` reads a step line such as `5. Manual step 1 of 8: Pull dust cover ... Source: PL-225 operating instructions, page 3, https://... Check: the step is done ...` into `{ n, body, citation?, check? }`. Pure, unit-tested.

Each panel: a numeral, the body, the check line, and a call-out (paper white) holding the citation when there is one. Steps whose body names the belt show the brick-red belt mark in the call-out: it is the new part in that step. Behind each panel from step 2 on, a plate-gray ghost panel holds the previous step's numeral and first words, offset up and left so the keylines overlap. On a phone the call-out comes first in the panel's grid order, so it sits above its step.

## Evidence card

Opens with the inventory panel (candidates and verdict marks), then numbered sections: 1 the rating plate (a table with tabular numerals), 2 what was seen, 3 your exact variant, 4 the candidate parts (each a call-out with its full verdict), 5 fitting the belt (the manual's eight steps), 6 the repair steps, 7 the outcome. Every data attribute the Playwright tests use stays.

## Browser surfaces

`:focus-visible` 3px accent outline, 2px offset. `::selection` build yellow on ink. `text-underline-offset: 0.2em`, 2px underline. `scrollbar-color: var(--ink) var(--sky)`. Tables use `font-variant-numeric: tabular-nums`. `color-scheme: light`.

## Tests

- `test/home-case.test.ts`: `splitStep` on a manual step, a plain step and a line with no number; the hero case's names, claim lines, and browser verdicts matching the evidence card; unknown without a plate.
- `test/visual-world.test.ts`: the stylesheet has no `box-shadow`, gradient or `backdrop-filter`; the brick red appears only in the belt rules and the does-not-fit mark; no em dash or emoji in the web sources; the font files exist in `public/fonts`.
- Playwright: `/check` generic belt shows INCORRECT with the identity rule and ARP1552 page 6; the home first viewport (headline, inventory with three verdicts, live check picking the generic belt and typing PL-225, the unknown state); the evidence card tests updated where the label changed; a 375px run of home checks there is no sideways scroll.
