# Tasks: signed-verdict

- [x] 1. `packages/mcp/src/signing.ts`: canonical JSON, key file (create 0600 in 0700), key id, sign, verify with `timingSafeEqual`. Check: `npm run typecheck -w @second-wind/mcp` exits 0.
- [x] 2. Sign in the registered `check_fit` tool (not in `checkFit`). Check: `npm run build -w @second-wind/mcp` exits 0.
- [x] 3. Gate verifies the signature first on a `fits` record, and blocks a technician flag from the re-run. Check: `node --check scripts/repair-gate.mjs` exits 0.
- [x] 4. Agents: take `~/.second-wind/` out of `fs_read` for `turntable-tech` and `grill-tech`. Check: both files parse as JSON.
- [x] 5. MCP tests: test key in helpers, `signing.test.ts` (round trip, key file, property), signature present in `check_fit`. Check: `npx vitest run packages/mcp` passes.
- [x] 6. Gate tests: signed fixtures, and the four blocks plus the allow. Check: `npx vitest run scripts` passes.
- [x] 7. Re-sign `verdict.json` from the built `check_fit` on its recorded input. Check: the gate allows the write, and `git diff` shows only the added `signature`.
- [x] 8. Docs: "Signed verdicts" section, the paragraph "What the gate does not catch", CHANGELOG line. Check: no em dash in the changed files.
- [x] 9. `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`. Report "N/N tests".
- [x] 10. Follow-up: agent step 5 says to save the whole `check_fit` result unchanged, and `write-repair-spec.mjs` copies a signature in its input into `verdict.json` unchanged (never creates one), with one test and the skill text. Check: `npm run build` and `npm test` pass.
- [x] 11. Follow-up: the gate accepts the flat layout and the nested `check_fit` result as the tool returns it, and verifies the signature on both. `check_fit` output is unchanged. Gate tests: genuine nested allowed, nested with tampered input blocked. Check: `npm run build` and `npm test` pass.
