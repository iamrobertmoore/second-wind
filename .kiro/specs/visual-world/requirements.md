# Requirements: visual world

Restyle `apps/web` as a numbered build-instruction booklet. Every behaviour, data source and test of the `web` spec stays. This spec changes how the site looks and how the home page is laid out, and adds a live check to the home page.

## User story

As the owner of an unsupported device, I want the site to read like the instruction booklet for my repair, so that I can see at a glance which part fits, try my own part, and follow the steps in order.

## Requirements

### R1. The world
1. The page ground is sky blue (#AEE1FF), ruled by a faint module grid drawn as a repeating SVG image.
2. Every panel and every drawn part has a black 2px keyline.
3. Call-out boxes are paper white. The inventory panel is build yellow (#FFCD00). Ghosted earlier steps are plate gray (#D9D9D9).
4. Brick red (#E53935) is used only for the new part in a step (the belt in the drawing and the belt mark in a step's call-out) and for the red X of the verdict law.
5. Accent blue (#147BD1) is used for actions and links. Where text must reach 4.5:1, link text uses a deeper shade of the accent and keeps the accent underline.
6. Depth comes only from overlapping keyline panels. The stylesheet has no `box-shadow`, no gradient and no `backdrop-filter`.
7. No studded bricks, no figures, no third-party logos. Icons are authored SVG in one stroke weight. No emoji or unicode symbol glyphs stand in for icons.

### R2. Verdict law
1. Everywhere on the site a verdict or check result is shown as one mark plus a word: `fits` is a blue tick with FITS; `does_not_fit` is a red X with INCORRECT; `unknown` is a yellow question mark with UNKNOWN; `skipped` is a gray dash with SKIPPED.
2. No other element uses those colour and symbol pairs.
3. Screen readers hear the plain result as well ("does not fit" for INCORRECT).
4. A verdict of `unknown` says what evidence is missing. When the variant is unknown it says: photograph the rating plate on the back.

### R3. Type
1. Archivo, variable, is self-hosted from `apps/web/public/fonts` with `@font-face`. No font is loaded from a third party.
2. Step numbers are giant heavy numerals. Display size is at most 6rem; letter spacing is never below -0.04em.
3. Running text uses plain Archivo with a measure of 65 to 75 characters.
4. Numbers in tables use tabular numerals.

### R4. Home, first viewport
1. Left two-thirds: a giant numeral 1, the headline "Will this part fit your exact model?", one line of explainer, over a keyline isometric line drawing of the PL-225 platter turned upside down, the belt in brick red, and a dashed arrow to the motor pulley.
2. Top right: a build-yellow inventory panel headed PARTS FOR THIS REPAIR. It lists the case's candidate belts with their verdict marks, computed by the rules engine at build time: belt A fits, belt B fits, generic belt INCORRECT.
3. Right column below it: the live check call-out, the primary action. The visitor picks one of the case's candidates or types a part's claimed model or part number. The verdict comes from `decide` in the browser as the input changes, with every check and its manual page.
4. The live check has an empty state (nothing chosen or typed), an unknown state (the visitor says the plate has not been read) and an error state (the engine throws). None of them reads as fits.
5. No eyebrow or kicker labels above headings, no row of same-size icon cards, no hero-metric block.

### R5. Home, below the fold
1. The repair as numbered steps from the repair spec's `tasks.md`. Each step is a panel with a big numeral. The previous step shows ghosted in plate gray behind it. A step that cites a manual page shows the citation in a paper-white call-out; on a phone the call-out sits above its step.
2. The planned strobe-disc check, from the case file.
3. The e-waste figure and the money saved, from `lib/figures.ts` (kept in step with `docs/sources.md`), each with its source.
4. The path to use Second Wind in Kiro, linking to `/kiro`.
5. Links to every evidence card, to `/check` and to `/kiro`. The repair status ("Repair in progress") and the labelled placeholder photo stay on the page until the case records an outcome.

### R6. Other pages
1. The evidence card, `/check` and `/kiro` use the same world and the same verdict law. They are readable and dense.
2. The evidence card reads as the booklet's parts inventory followed by numbered sections. Every fact keeps its citation.
3. The safety-critical warning and the "qualified technician" line stay, styled without brick red.

### R7. Browser surfaces
1. Focus rings are visible: 3px accent blue with an offset.
2. Text selection, underline offset and scrollbar colours come from the palette.

### R8. States and motion
1. Hover, focus and disabled states exist for links, buttons, inputs and choices.
2. At 375px wide nothing scrolls sideways; step panels stack; call-outs sit above their step.
3. One authored motion only: on load the red belt drops once along its dashed arrow, ease-out, from a position that is already visible. With `prefers-reduced-motion: reduce` it does not move.

### R9. Contrast
1. Body text is at least 4.5:1 on sky blue and on white.
2. Secondary text is a dark tint of the ink, never plain gray on blue.

### R10. Tests
1. Every existing unit test passes. New pure helpers have unit tests.
2. The Playwright tests cover the new structure: the generic belt shows INCORRECT with its rule and page on `/check`, on the evidence card and in the home live check.
3. Build, typecheck, lint, root tests and Playwright all run, and the counts are reported.
