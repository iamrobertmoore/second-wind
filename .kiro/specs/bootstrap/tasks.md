# Tasks: bootstrap

- [x] 1. Root `package.json`, `tsconfig.base.json`, `.gitignore`. Check: `npm pkg get workspaces` lists five entries.
- [x] 2. Repository files: `LICENSE`, `CHANGELOG.md`, `README.md`. Check: `grep -c Unreleased CHANGELOG.md` prints 1.
- [x] 3. Workspace placeholders with `package.json`, `tsconfig.json`, `src/index.ts` for all five workspaces. Check: `ls` shows each `src/index.ts`.
- [x] 4. Install dev dependencies at the root (typescript, vitest, fast-check, eslint, typescript-eslint, @types/node). Check: `npm ls --depth=0` exits 0.
- [x] 5. `clamp` in `packages/rules`, with one example test and one property test. Check: `npx vitest run` passes.
- [x] 6. ESLint config. Check: `npm run lint` exits 0.
- [x] 7. Build and typecheck. Check: `npm run typecheck` and `npm run build` exit 0.
- [x] 8. GitHub Actions workflow `.github/workflows/ci.yml`. Check: file parses as YAML and runs typecheck, lint and test.
- [x] 9. House rule scan. Check: no em dash in any file outside `node_modules`.
- [x] 10. Run `npm test` at the root and report "N/N tests".
