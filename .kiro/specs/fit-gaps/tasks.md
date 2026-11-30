# Tasks: fit-gaps

- [x] 1. Rules engine: `PartKind`, `Part.kind`, `Candidate.kind`, voltage skip for mechanical parts. Examples and properties 1 to 3 in `packages/rules/test`; update the decide tests for belts A and B. Check: `npx vitest run packages/rules` passes.
  - Done: 68/68 in the package.
- [x] 2. Registry: `kind` in `device.schema.json`, `Part.kind` in types, PEB1060 mechanical, PYY1047 and PDG1012 electrical; registry tests. Check: `npx vitest run packages/registry` passes.
  - Done: `kind` is required on every part.
- [x] 3. Steering: `fit-rules.md` says voltage applies to electrical parts only. Check: `grep -n "electrical" .kiro/steering/fit-rules.md`.
  - Done.
- [x] 4. Case file and case schema: motor running, belt A ordered with dates, belts mechanical, new fields in schema and types; registry tests. Check: `npx vitest run packages/registry` passes.
  - Done: 24/24 in the package.
- [x] 5. MCP: `kind` through the catalogue; `plate` and optional `type_code` in `check_fit` and `lookup_variant`; tests with the real plate and property 4. Check: `npx vitest run packages/mcp` passes.
  - Done: 54/54 in the package.
- [x] 6. Web: adapter passes `kind`; case view gets observations, motor and order; repair page renders them; unit tests and Playwright test. Check: `npm run typecheck -w @second-wind/web` and `npm run e2e -w @second-wind/web` pass.
  - Done: 5/5 Playwright tests.
- [x] 7. House rule scan: no em dash, no marketplace or seller name, no rival name in the changed files. Check: `grep` finds nothing.
  - Done: grep finds nothing.
- [x] 8. Run `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` and the web Playwright test. Report exact counts and anything not checked.
  - Done: 169/169 tests (15 files), 5/5 Playwright tests.
