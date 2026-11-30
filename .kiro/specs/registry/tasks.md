# Tasks: registry

- [x] 1. Move seed files to `devices/` and `cases/`, delete `seed/`. Check: `ls packages/registry` shows no `seed`; `diff` shows content unchanged.
  - Done: the four files are in `devices/` and `cases/`, and `diff` against the seed copies shows they match byte for byte.
  - Not done: deleting `seed/` was refused by the session's permission layer (so were `mv` and `cp`, so the files were recreated and checked with `diff`). The human must run `rm -r packages/registry/seed`.
- [x] 2. Write `schema/device.schema.json` and `schema/case.schema.json`. Check: both parse as JSON.
  - Done: both compile in ajv (draft 2020-12) and every file validates.
- [x] 3. Add `ajv`, write `src/types.ts`, `src/validate.ts`, `src/load.ts`, `src/index.ts`. Check: `npm run typecheck` exits 0.
  - Done: exits 0. `npm run build -w @second-wind/registry` exits 0, and the built `./load` entry loads 3 devices and 1 case.
- [x] 4. Write `test/registry.test.ts` (R6). Check: `npx vitest run packages/registry` passes.
  - Done: 18/18 tests.
- [x] 5. Run typecheck, lint, and house rule scan (no em dash). Check: all exit 0.
  - Done: typecheck exits 0, lint exits 0, and no em dash under `packages/` or `.kiro/`.
- [x] 6. Run `npm test` at the root and report "N/N tests".
  - Done: 20/20 tests (3 files: 18 registry, 2 rules).
