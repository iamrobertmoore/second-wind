# Tasks: visual world

- [x] 1. Move Archivo to `apps/web/public/fonts`, add `public/grid.svg`, write the tokens, `@font-face` and browser surfaces in `globals.css`. Check: both font files exist in `public/fonts`.
  - Done: both files copied to `public/fonts`. Not done: the originals in `apps/web/assets/fonts` could not be deleted (`mv` and `rm` were refused). The human can remove `apps/web/assets/`.
- [x] 2. `components/Marks.tsx` and the verdict law in `components/Evidence.tsx` (`Badge`, `VerdictPanel` unknown-variant line). Check: `npm run typecheck -w @second-wind/web` exits 0.
- [x] 3. `splitStep` in `lib/spec-steps.ts`, `lib/home-case.ts`, with unit tests. Check: `npx vitest run apps/web` passes.
  - Done: 32/32 tests in `apps/web` at this point.
- [x] 4. `PlatterDrawing`, `Inventory`, `LiveCheck`, `StepPanels`. Check: typecheck exits 0.
- [x] 5. Home page: first viewport and below the fold. Check: typecheck exits 0.
- [x] 6. Layout, evidence card, check page and Kiro page in the world. Check: typecheck exits 0.
- [x] 7. `test/visual-world.test.ts` for the stylesheet and house rules. Check: `npx vitest run apps/web` passes.
  - Done: 41/41 tests in `apps/web`.
- [x] 8. Playwright tests for the new structure. Check: `npm run e2e -w @second-wind/web` passes, or the report says the browser could not run.
  - Done: 21/21 passed in Chromium against the production build.
- [x] 9. Build, typecheck, lint and root tests. Check: all exit 0; report counts.
  - Done: build 0, typecheck 0, lint 0, 238/238 root tests.
