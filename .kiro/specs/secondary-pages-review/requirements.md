# Requirements: secondary pages review

A design review of the evidence card (`/repairs/[case]`), `/check` and `/kiro` returned seven material fixes. This spec applies all seven and changes nothing else. The step drawings, their numbered call-outs, the Check lines and the verdict marks stay exactly as they are.

The visual rules are in `apps/web/DESIGN.md`. The rules engine, the registry, the MCP server and the generated `repair-*` spec files are out of scope.

## User story

As the owner of a turntable with a perished belt, I want the evidence card, the part check and the Kiro guide to show me what is on my plate, which belt was rejected and why, and what to do next, in plain words, so that I can follow the repair without decoding shorthand or reading the same thing twice.

## Requirements

### R1. The evidence card shows the real plate photo
1. Chapter 1 shows `apps/web/public/photos/pl-225-rating-plate.jpg` (1280 by 340), already prepared with the logo blurred.
2. The plate entry in `CASE_PHOTOS` (`lib/data.ts`) points at that file, has `placeholder: false`, and has alt text in owner language that names what the plate shows: PL-225, 220 to 240 V, 50 and 60 Hz, 2 W, BEAB Approved, and no type code printed.
3. The photo is shown at its true shape, not squeezed into a 640 by 400 box.

### R2. Candidate belts have no nested cards
1. Each belt shows its name and listing, what it claims, its order status when it has one, and one call-out: the deciding check (identity) with its verdict mark, its summary and its citation (manual, page, quote).
2. The skipped checks fold into one line: "4 checks skipped: the manual gives no rating, connector, size or power source". The count and the list come from the checks that were skipped, not from fixed text.
3. A check that is not skipped and is not the identity check (unknown or does not fit) is still shown, so folding never hides missing evidence.
4. "A listing's claim is the seller's statement, not a measurement" appears once on the page, in the chapter intro. The engine's summary carries that sentence, so the page removes it from the summary it displays. The engine is unchanged.

### R3. One list of steps, not two
1. The chapter that lists the manual's eight steps is removed. Its citation (manual, page, link) and its "keep it unplugged" line become the intro to the step cards.
2. The chapters after it are renumbered. The card has six chapters.

### R4. The step count matches the screen
1. The intro states how many step cards there are, counted from the cards, and says in owner language what they cover.
2. The word "done" is not used for the count, since nothing can be ticked.

### R5. "What was seen" is in owner language
1. No internal shorthand: no file names of photos, no "Irrelevant to the strobe-disc payoff". Each observation is a plain sentence.
2. Every label is in sentence case ("Manual troubleshooting", "How to start it"). This holds for the plate table as well.
3. The motor line is a row of the same table as the other observations. Its `data-motor` hook stays.

### R6. The Kiro guide can be acted on
1. Step 1 links the repository, `https://github.com/iamrobertmoore/second-wind`.
2. `.kiro`, `power` and `examples/plates` are in code formatting wherever the guide names them.
3. The same guide text is used on the home page, so the two cannot disagree.

### R7. The part check is laid out like the booklet
1. The form has three numbered groups with the booklet's giant numerals: 1 the device (make, model, type, part), 2 what the listing says, 3 the button and the result.
2. The result is the 1:1 call-out box: the part icon, the verdict mark with its word, and the manual page. The checks that follow it are the same as before.
3. The empty state is the call-out's dashed outline with a question mark and the line "No check yet".
4. Same components, layout only. The one new drawn thing is a plain question-mark sign for the empty state. It is not a verdict mark.

### Tests
1. Unit tests cover the owner wording of observations, the folded skipped line, the seller note removal, the step count wording, the guide's markup and the photo entry.
2. Playwright tests are updated to the new structure, and a test checks that the seller sentence appears once on the card.
3. The label-overlap and marker checks stay green.
4. Build, typecheck, lint, root tests and Playwright all run. Counts are reported with anything not checked. Nothing is committed.
