# Tasks: secondary pages review

- [x] 1. Plate photo (R1): `CASE_PHOTOS` entry, `Photo` keeps the image shape. Check: `npx vitest run apps/web` passes.
- [x] 2. Owner wording helpers (R2, R4, R5): `observationLabel`, `observationText`, `withoutSellerNote`, `skippedLine`, `stepCountLine`, with unit tests. Check: `npx vitest run apps/web` passes.
- [x] 3. Evidence card chapters (R1 to R5): candidate call-outs, intro for the step cards, observations table, six chapters. Check: typecheck exits 0.
- [x] 4. Kiro guide (R6): `richParts`, `Rich`, guide text with repository link and code names, used on `/kiro` and the home page, with unit tests. Check: `npx vitest run apps/web` passes.
- [x] 5. Part check layout (R7): `QuestionSign`, `ResultBox`, three numbered groups. Check: typecheck exits 0.
- [x] 6. Playwright tests updated to the new structure, plus the single seller sentence test. Check: the evidence card, check and home Playwright files pass.
- [x] 7. Build, typecheck, lint, root tests and Playwright. Check: all exit 0; report counts and anything not checked. Nothing is committed.
