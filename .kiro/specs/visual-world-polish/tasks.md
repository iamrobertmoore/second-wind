# Tasks: visual world polish

- [x] 1. Step groups and owner text: twelve groups, a drawing for every known move, `ownerText`, `ownerContext`, with unit tests. Check: `npx vitest run apps/web` passes.
- [x] 2. `DrawingFrame` labels: overlay when wide, numbered pins and key when narrow, leaders from the anchor, printed text on parts. Check: typecheck exits 0.
- [x] 3. Drawings for the plate, the part, the size and the strobe check; relocate every label anchor. Check: typecheck exits 0.
- [x] 4. `PlatterDrawing` labels inside the frame; `StepPanels` with owner text and no text-only panel; evidence card and home intro in owner words. Check: typecheck exits 0.
- [x] 5. Stylesheet: container query for labels, step grid columns and last-card span, content-height cards, inventory rhythm, shorter phone first section. Check: build exits 0.
- [x] 6. `Inventory` rows with one structure and a short claim line. Check: typecheck exits 0.
- [x] 7. Update Playwright tests and add `e2e/labels.e2e.ts` at 390, 640, 768, 1024 and 1440. Check: `npm run e2e -w @second-wind/web` passes.
- [x] 8. Repair-spec generator test still passes and the generated spec files are unchanged. Check: `npx vitest run scripts` passes and `git status` shows no change under `.kiro/specs/repair-*`.
- [x] 9. Build, typecheck, lint, root tests and Playwright. Check: all exit 0; report counts and anything not checked.
