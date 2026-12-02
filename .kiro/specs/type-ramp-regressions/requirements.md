# Requirements: type ramp regressions

The last batch snapped font sizes to the ramp in `apps/web/DESIGN.md`. It introduced two regressions and left one carry-over. This spec fixes those three and changes nothing else. No type step is added.

## User story

As the owner of a turntable with a perished belt, I want the step numbers and the home headline to stay large on my phone, and the part check's result to show the one check that decided it, so that I can follow the booklet and read the result without wading through repeats.

## Requirements

### R1. Phone numerals
1. At 390 wide, the chapter and step numerals on `/repairs`, `/check` and `/kiro` use the documented Numeral step, `clamp(3.5rem, 9vw, 6rem)`, up to 40rem wide.
2. Each of those numerals is at least 1.6 times the font size of the heading beside it.
3. Above 40rem the numerals are unchanged.

### R2. Home headline on a phone
1. The home h1 stays on the Display step at every width. It no longer drops to the Headline step at 30rem and below.
2. At 390 by 844, the h1 is larger than the "Check a belt" panel heading by at least 1.25 times.
3. At 390 by 844, at least 50% of the first section is in the first viewport and the first belt option is inside it.
4. On desktop the page is unchanged.

### R3. The filled `/check` result
1. Below the 1:1 call-out, the result shows the deciding check with its citation, any check that is not skipped, and one line for the skipped checks: "4 checks skipped: the manual gives no rating, connector, size or power source".
2. "A listing's claim is the seller's statement, not a measurement." appears once in the result.
3. The home page's live check is unchanged.
4. `filled-1440.png` and `filled-390.png` in `apps/web/.impeccable/review/check/` are saved again by the existing Playwright test.

### Tests
1. A Playwright test asserts that the numeral font size at 390 is at least 1.6 times the adjacent heading's, on `/repairs`, `/check` and `/kiro`.
2. A Playwright test asserts the home h1 size at 390 and the first-viewport rule.
3. The `/check` filled test asserts one skipped line, no SKIPPED card and one seller sentence.
4. Build, typecheck, lint, root tests and Playwright all run. Counts are reported with anything not checked.

### Out of scope
Any other visual change, the rules engine, the registry, the MCP server and the generated `repair-*` specs.
