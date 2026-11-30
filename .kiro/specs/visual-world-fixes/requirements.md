# Requirements: visual world fixes

An independent design review of the home page found eight material problems. This spec fixes all eight. Fixes 1, 2, 3 and 8 also apply to the evidence card, because it uses the same step panels and inventory. Everything the review said to keep stays: the giant 1 over the question on desktop, the platter drawing with the red belt and dashed arrow, the yellow parts panel with its marks, 2px keylines, no shadows, the sky ground and grid.

The surface contract is `apps/web/.impeccable/surfaces/app-page-tsx.md`. Its wording is not copied into any source file.

## User story

As the owner of a turntable with a perished belt, I want every step of the repair drawn, every verdict backed by its manual page, and a first screen that works on a phone, so that I can follow the repair without guessing.

## Requirements

### R1. Every step has a drawing
1. The repair's steps are grouped so that each drawing teaches one move. The groups are: unplug at the wall; lift the platter off; turn it upside down; belt round the inner rim; thumb pulls a loop through the hole and a finger takes it from the top; lower the platter onto the spindle; release the belt onto the pulley, flat and untwisted; plug in and check with the strobe disc.
2. Each drawing is an authored keyline isometric SVG in the idiom of `PlatterDrawing`: 2px ink keylines, flat fills, no shadows, no gradients. It shows the prior state ghosted in plate gray, the new part in brick red, a dashed target outline where the part goes, and an arrow.
3. The release drawing shows the correct, flat belt beside a crossed-out twisted belt, using the verdict marks (tick and INCORRECT X).
4. A step panel has no drawing only when it is a pure check: the variant, the part, the dimensions.
5. Each drawing has a title and a description for screen readers.

### R2. No ghost tabs
1. The gray truncated-text tabs above step cards are removed, on the home page, the evidence card and the Kiro guide.
2. Where a panel needs depth it uses a plain offset plate-gray keyline panel with no text.

### R3. Verdict law and citations
1. Every row of PARTS FOR THIS REPAIR shows its manual citation beside its badge, for example "PEB1060, ARP1552 parts list, page 6", as a link.
2. The step call-out for the new part shows its FITS mark and the manual page. It appears only when the rules gave the part `fits`.
3. Step 4 (dimensions) shows the UNKNOWN badge with the yellow question mark.

### R4. Mobile first viewport (390 by 844)
1. Drawing labels render at 14px or more.
2. The header is one row, with a compact nav.
3. The explainer is one short sentence.
4. On narrow screens the live check comes before the inventory panel.
5. At least half of the first section's lead block (numeral, headline, explainer, drawing) is inside the first viewport, and the top of the live check is in view or close below it.

### R5. Desktop first viewport (1440 by 900)
1. The first inputs of the live check are inside 900px.
2. The left column does not end more than 150px above or below the right column when the live check is empty.
3. Inventory rows are condensed: name and claim on one block, verdict and citation on one line, and a short footer.
4. The drawing grows to fill the left column.

### R6. Copy
1. The eight manual steps do not repeat one source line. "PL-225 operating instructions, page 3" is cited once for the run.
2. Each manual step has its own observable check, such as "the belt sits in the groove all the way round" or "the loop is on your finger".
3. Citation links do not break one word per line in narrow call-outs.

### R7. Truth and house style
1. No page names a retailer or a third-party product brand.
2. The saving line says a new entry-level belt-drive turntable was listed at GBP 119 on 25 Nov 2026, links to `docs/sources.md` for the source, and names no shop or product.
3. `docs/sources.md` is not changed.

### R8. Navigation state
1. The active nav link has `aria-current="page"` on every page that has a nav link.

### R9. Tests
1. Unit tests cover the step grouping, the new-part view and the citation helper.
2. Playwright tests cover: each grouped step has a drawing; no ghost tabs; the inventory citations; the new-part call-out; step 4 UNKNOWN; the mobile and desktop first viewports; labels at 14px or more; `aria-current`; and that no retailer or brand name appears in rendered pages.
3. Build, typecheck, lint, root tests and Playwright all run, and the counts are reported.

### Out of scope
Rules, registry and MCP packages. Photographs. Committing, pushing or deploying.
