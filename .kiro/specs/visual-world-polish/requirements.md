# Requirements: visual world polish

The design review's verdict pass left six items. This spec closes all six. Everything the review passed stays: the giant 1 over the question, the platter drawing with the red belt and dashed arrow, the yellow parts panel and its marks, 2px keylines, no shadows, the sky ground and grid, the eight drawn moves, the verdict marks, the citations.

The surface contract is `apps/web/.impeccable/surfaces/app-page-tsx.md`. Its wording is not copied into any source file.

## User story

As the owner of a turntable with a perished belt, I want every step drawn the same way, labels I can read without them sitting on top of each other, and plain words instead of file names, so that I can follow the repair on a phone or a desktop without guessing.

## Requirements

### R1. Steps 2 to 4 are drawn
1. Step 2 (check your plate) shows a rating plate in the keyline idiom. The plate carries the supply range and the model. Two small elimination marks sit beside it: type RD ruled out by the single supply range, type WEM ruled out by the BEAB mark, type WB left.
2. Step 3 (get the belt) shows the belt at 1:1 in a paper call-out box. The box carries the FITS mark and the manual page. It shows FITS only when the rules gave the part `fits`; otherwise it shows the UNKNOWN mark and no page.
3. Step 4 (check the size) shows the belt with a dashed size outline and the yellow UNKNOWN mark.
4. No step panel is text only. A line the grouping does not recognise is the only panel without a drawing.
5. Each new drawing has a title and a description for screen readers, and uses the shared verdict marks.

### R2. The first viewport on a phone (390 by 844)
1. At least half of the first section shows inside the first viewport.
2. Every hero drawing label sits wholly inside its frame, with room to spare.

### R3. Drawing labels on narrow screens
1. No label overlaps another label, overlaps the part it points at, or is clipped by its frame.
2. Where the drawing is wide enough, labels sit over the drawing. Where it is narrow, each label becomes a numbered pin on the drawing and a numbered key under it.
3. Labels stay at 14px or more in both layouts.
4. R3.1 holds at 390, 768, 1024 and 1440 wide, for the hero drawing and for every step drawing.

### R4. The desktop step grid
1. A step card is as tall as its own content. It is not stretched to the height of its neighbour.
2. The last row of cards is full: the count of panels divides by the number of columns, or the last card spans the row. The repair is grouped into twelve panels, so two and three columns both fill.
3. No panel ends in a large empty area.

### R5. The inventory panel
1. Every row has the same structure and rhythm: the name with its claim line, then the badge with its citation.
2. No row has a blank line that another row lacks.

### R6. Owner language
1. The website's step text and evidence card use no spec file name (such as `requirements.md`) and no internal id (such as `belt-A`).
2. The website says "the belt you ordered (listed as fitting the PL-225)" and "the variant worked out from your plate (type WB)".
3. The generated spec files in `.kiro/specs/repair-*` are not changed. Only what the website shows is translated.
4. The repair-spec generator test still passes.

### R7. Tests
1. Unit tests cover the new groups, the translation of step text and the label layout data.
2. Playwright tests cover: a drawing in every step; the plate, belt and size drawings' content; label overlap, part overlap and clipping at 390, 768, 1024 and 1440 wide; the first-viewport share at 390; the grid rows at 1440; the inventory rows; owner language.
3. Build, typecheck, lint, root tests and Playwright all run, and the counts are reported with anything not checked.

### Out of scope
Rules, registry and MCP packages. The generated repair spec files. Photographs. Committing, pushing or deploying.
