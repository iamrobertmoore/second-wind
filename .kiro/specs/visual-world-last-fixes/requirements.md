# Requirements: visual world last fixes

The design review's last pass found two regressions. This spec fixes both and changes nothing else. Everything the review passed stays.

The surface contract is `apps/web/.impeccable/surfaces/app-page-tsx.md`. Its wording is not copied into any source file. The visual rules are in `apps/web/DESIGN.md`.

## User story

As the owner of a turntable with a perished belt, I want each belt option on my phone to say what it claims, and every numbered marker on a drawing to point at something I can see, so that I can choose a belt and follow each step without guessing.

## Requirements

### N1. The live check keeps its claims on a phone
1. Below the narrow breakpoint, each option in "Which belt?" shows its claim next to its name, in a short form: "Listed for PL-225", "Part PEB1060", "No model or part number". The wide form is unchanged.
2. The short form comes from one function in `lib/home-case.ts`, so the words are tested in one place and the claim is never invented in the component.
3. The space is recovered elsewhere: tighter drawing-frame padding, explainer, header and inventory spacing. No option's claim is hidden to make room. The check's one-line explainer stays hidden on a phone, as before.
4. At 390 by 844, at least 50% of the home page's first section is in the first viewport, and the first belt option is inside the first viewport.

### N2. Every numbered marker points at something drawn
1. Step 3 (the belt at 1:1): markers 1 and 2 are dropped. The FITS badge and the citation link are shown as the call-out itself, under the box, with no number. When the part is not proven to fit, the UNKNOWN badge and its line are shown the same way.
2. Step 12 (strobe disc): marker 3, "If it drifts, unplug and stop", is dropped from the drawing. The step's own text already says it ("If anything is different from the steps above, unplug the device and stop"), and a test keeps it there. The spec files are not changed.
3. Every numbered marker in every drawing has a leader line that ends on a drawn element, or sits on one. A marker with neither is a failure.
4. The release drawing's "Flat belt" and "Twisted belt" markers and the plate drawing's markers are given leaders that end on a drawn element. The test also found three existing leaders that ended in empty space (hero "New belt" while the belt dropped, rim "Platter, upside down", loop "Finger from the other side"); the last two are moved onto the part.

### Tests
1. A Playwright test checks N2.3 in the browser for every drawing, on the home page and the evidence card, at 390 and 1440 wide: each leader's end lies on a painted shape of its drawing, and each marker without a leader lies on a painted shape.
2. A unit test checks the short claim wording and that the drawings' source has no unanchored label.
3. The existing label checks (overlap, part cover, clipping, 14px) still pass at 390, 640, 768, 1024 and 1440.
4. Build, typecheck, lint, root tests and Playwright all run. Counts are reported with anything not checked.

### Out of scope
Any other visual change, the generated `repair-*` spec files, the rules engine, the registry and the MCP server.
