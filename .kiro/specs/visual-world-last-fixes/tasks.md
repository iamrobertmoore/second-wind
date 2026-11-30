# Tasks: visual world last fixes

- [x] 1. Short claims: `shortClaim`, `LiveCandidate.shortClaim`, two spans in each live-check option, with unit tests. Check: `npx vitest run apps/web` passes.
- [x] 2. Phone stylesheet: show the short claim, recover space so at least half of the first section and the first option are in view at 390 by 844. Check: the first-viewport Playwright test passes.
- [x] 3. Step 3 call-out: `DrawingFrame` `callout`, FITS badge and citation without numbers. Check: typecheck exits 0.
- [x] 4. Step 12: drop the unanchored marker; add or move leaders so every marker ends on a drawn element. Check: typecheck exits 0.
- [x] 5. Tests: `test/drawing-markers.test.ts`, the marker test in `e2e/labels.e2e.ts`, and the step 3 selectors in `e2e/home.e2e.ts`. Check: `npx vitest run apps/web` and the labels Playwright file pass.
- [x] 6. Build, typecheck, lint, root tests and Playwright. Check: all exit 0; report counts and anything not checked.
