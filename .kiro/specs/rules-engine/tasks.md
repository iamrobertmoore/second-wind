# Tasks: rules-engine

- [x] 1. Types, `range.ts` and `normalise.ts` in `packages/rules/src`. Check: `npm run typecheck` exits 0.
- [x] 2. `evidence.ts` (`requireEvidence`) and `verdict.ts` (`combine`); example tests and properties 1, 2, 3 and 7. Check: `npx vitest run packages/rules` passes.
- [x] 3. `variant.ts` with `resolveVariant`; example tests (PL-225 two-step inference) and property 8. Check: `npx vitest run packages/rules` passes.
- [x] 4. `rules/voltage.ts`; example tests and property 4. Check: `npx vitest run packages/rules` passes.
- [x] 5. `rules/identity.ts`; example tests and property 6. Check: `npx vitest run packages/rules` passes.
- [x] 6. `rules/connector.ts` and `rules/dimension.ts`; example tests. Check: `npx vitest run packages/rules` passes.
- [x] 7. `rules/supply-source.ts`; example test for the PS-LX45P. Check: `npx vitest run packages/rules` passes.
- [x] 8. `decide` in `verdict.ts` and the public `index.ts`; seed tests (belts A, B, C, Sony, unknown variant) and property 5. Check: `npx vitest run packages/rules` passes.
- [x] 9. Remove the bootstrap `clamp` function and its two tests. Check: `grep -rn clamp packages/rules/src packages/rules/test` finds nothing.
- [x] 10. Purity and house rule scan: no Node imports, `Date`, `Math.random` or `fetch` in `src`; no em dash in the package or the spec. Check: `grep` finds nothing.
- [x] 11. Run `npm run typecheck`, `npm run lint` and `npm test` at the root. Report "N/N tests". Result: 57/57 tests.
