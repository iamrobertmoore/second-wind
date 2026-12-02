# Tasks: secondary pages polish

- [x] 1. Plate photo (R1): `narrow` source in `CASE_PHOTOS`, `picture` in `Photo`, unit and Playwright tests. Check: `npx vitest run apps/web` passes.
- [x] 2. Empty check result (R2): UNKNOWN mark in `ResultBox`, Playwright test that saves `filled-1440.png` and `filled-390.png`. Check: the check Playwright file passes and both files exist.
- [x] 3. Check labels (R3): every label above its control with equal spacing, with a Playwright test. Check: the check Playwright file passes.
- [x] 4. Observations on a phone (R4) and the step note icon (R5): CSS and Playwright tests. Check: the evidence card Playwright file passes.
- [x] 5. Type ramp (R6): caption step in DESIGN.md and design.json, snapped `globals.css`, ramp test. Check: `npx vitest run apps/web` passes, and a browser pass at 390 and 1440 shows no overflow.
- [x] 6. Build, typecheck, lint, root tests and Playwright (R7). Check: all exit 0; report counts and anything not checked. Nothing is committed.
