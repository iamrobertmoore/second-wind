# Tasks: type ramp regressions

- [x] 1. Numerals: `.numeral-md` takes the Numeral step under 40rem. Check: the numeral Playwright test passes.
- [x] 2. Home headline: remove the phone override of the h1. Check: the home first-viewport Playwright test passes.
- [x] 3. Filled `/check` result: `folded` on `VerdictPanel`, shared `decidingCheck`. Check: typecheck exits 0.
- [x] 4. `DESIGN.md`: update the Numeral, Headline and Layout lines. Check: `npx vitest run apps/web` passes.
- [x] 5. Tests: numeral ratio at 390, home h1 size, filled check assertions. Check: the affected Playwright files pass.
- [x] 6. Re-save `filled-1440.png` and `filled-390.png` from the existing test. Check: both files have a new timestamp.
- [x] 7. Build, typecheck, lint, root tests and Playwright. Check: all exit 0; report counts and anything not checked.
