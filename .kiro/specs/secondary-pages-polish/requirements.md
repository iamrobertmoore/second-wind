# Requirements: secondary pages polish

The design review of the evidence card (`/repairs/[case]`) and `/check` passed, and left six small fixes. This spec applies all six and changes nothing else. The rules engine, the registry, the MCP server, the generated `repair-*` spec files and every drawing stay as they are.

The visual rules are in `apps/web/DESIGN.md`.

## User story

As the owner of a turntable with a perished belt, I want the evidence card and the part check to fit my screen, read in a clear order and look the same as the rest of the booklet, so that I can follow them on a phone or a desktop without squinting.

## Requirements

### R1. The plate photo fits the screen
1. Chapter 1 of the evidence card uses a `picture` element. Below 40rem it serves `apps/web/public/photos/pl-225-rating-plate-narrow.jpg` (900 by 528). From 40rem it serves `pl-225-rating-plate.jpg` (1280 by 340).
2. Both files use the same alt text.
3. The photo is never cropped or scaled up by CSS. It keeps the shape of the file being shown.

### R2. The empty check result uses the UNKNOWN mark
1. In the empty result box on `/check`, the dashed box shows the verdict system's yellow UNKNOWN mark from `components/Marks.tsx`, not a plain ink question mark.
2. A Playwright test fills the check (make Pioneer, model PL-225, type inferred from the plate, a listing claiming PL-225) and saves full-page screenshots to `apps/web/.impeccable/review/check/filled-1440.png` and `filled-390.png`. A reviewer can see the filled call-out at 1:1 with its FITS mark.

### R3. Every `/check` label sits above its control
1. At 1440 wide, the Make, Model and Part to replace labels sit on their own line above their selects, as Type does.
2. The spacing between a label and its control is the same for every field, and comes from the DESIGN.md spacing set.

### R4. What was seen reads label above value on a phone
1. Below 40rem, each observation in chapter 2 shows its label on one line and its value on the next. It is not a two-column table.
2. From 40rem the table is unchanged.

### R5. The step note leads with its icon
1. In chapter 5, the eye icon sits on the same line as the first sentence of the note, at every width. It does not sit alone above it.

### R6. The type ramp is the documented ramp
1. Every `font-size` in `apps/web/app/globals.css` is a step in the `typography` tokens of `DESIGN.md`. The 20 literal sizes the design detector reported are snapped to the nearest documented step.
2. Small text needs one step below body. `DESIGN.md` gains exactly one step, `caption` at 0.875rem, in both its frontmatter typography tokens and its Typography section. `.impeccable/design.json` lists it with the other steps.
3. Text that moves to a new step is checked in a browser at 390 and 1440 wide, and nothing overflows or is clipped.
4. A test fails when a `font-size` in the stylesheet is not on the ramp.

### R7. Tests stay green
1. Unit and Playwright tests are updated to match R1 to R6.
2. Every overlap, marker and clipping test still passes without being weakened.
3. Build, typecheck, lint, root tests and Playwright all pass. Nothing is committed.
