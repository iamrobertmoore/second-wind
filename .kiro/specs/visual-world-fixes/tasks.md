# Tasks: visual world fixes

- [x] 1. Repair spec copy: cite the manual page once, give each manual step its own check, add the lift step. Check: `npx vitest run scripts apps/web` passes.
  - Done: the committed `tasks.md` matches the generator (`scripts/write-repair-spec.mjs` now cites a run once and takes an optional per-step check).
- [x] 2. `lib/step-groups.ts` and `lib/home-case.ts` helpers, with unit tests. Check: `npx vitest run apps/web` passes.
- [x] 3. `DrawingFrame`, `StepDrawings` (eight drawings) and `PlatterDrawing` labels. Check: typecheck exits 0.
- [x] 4. `StepPanels` (grouped panels, no ghost tabs, new-part call-out, step 4 unknown) and the Kiro page. Check: typecheck exits 0.
- [x] 5. `Inventory` condensed rows with citations. Check: typecheck exits 0.
- [x] 6. Layout and nav: single-row header, `NavLinks` with `aria-current`. Check: typecheck exits 0.
- [x] 7. Home page and stylesheet: mobile order, desktop balance, citation wrapping. Check: build exits 0.
- [x] 8. Saving line without shop or product, link to `docs/sources.md`. Check: `npx vitest run apps/web` passes.
  - Not done: the repository's public address is not in the repo, so the link is the relative path unless `NEXT_PUBLIC_REPO_URL` is set at build time.
- [x] 9. Update unit tests and Playwright tests. Check: root tests and `npm run e2e -w @second-wind/web` pass.
- [x] 10. Build, typecheck, lint, root tests and Playwright. Check: all exit 0; report counts and anything not checked.
  - Done: build 0, typecheck 0, lint 0, 254/254 root tests, 34/34 Playwright (Chromium, port 3217 because 3100 was taken).
