# Design: bootstrap

Keep it minimal. The only tools beyond TypeScript are the ones the requirements name: vitest, fast-check, and a linter.

## Layout

```
package.json            workspaces, root scripts, dev dependencies
tsconfig.base.json      strict, ES2022, NodeNext modules
eslint.config.js        typescript-eslint recommended
.github/workflows/ci.yml
packages/rules/         src/index.ts, test/*.test.ts, test/*.property.test.ts
packages/registry/      src/index.ts
packages/mcp/           src/index.ts
apps/web/               src/index.ts
power/                  src/index.ts
LICENSE  CHANGELOG.md  README.md  .gitignore
```

## Workspaces
Each workspace is a private ES module package (`"type": "module"`) with scripts `build` (`tsc -p .`) and `typecheck` (`tsc -p . --noEmit`). Its `tsconfig.json` extends `../../tsconfig.base.json` (`../tsconfig.base.json` for `power`), sets `outDir: dist` and includes `src`. Tests are excluded from the build and checked by the root typecheck through a separate `tsconfig.test.json` in `packages/rules`.

The root scripts run the workspace scripts with `npm run <script> --workspaces --if-present`.

## Placeholder code
`packages/rules/src/index.ts` exports one pure function, `clamp(value, min, max)`. It gives the tests something real to check. The other workspaces export a name constant only.

## Tests
- Example test: `clamp(15, 0, 10)` returns 10.
- Property test (fast-check): for any numbers with `min <= max`, `clamp` returns a value between `min` and `max`.

Vitest runs from the root with `vitest run`, finding `packages/*/test/**/*.test.ts`. Its default reporter prints the pass count.

## Lint
ESLint flat config with `typescript-eslint` recommended rules, run over `packages`, `apps` and `power`. This is the one dependency beyond the named tools, needed because CI must run lint.

## CI
One job on `ubuntu-latest`, Node 22, triggered by `push` and `pull_request`: `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`. No secrets, no deploy step.

## Decisions
- No Turborepo, Nx or bundler: `tsc` and npm workspaces are enough.
- Single root install of test tools avoids version drift.
- Node engines set to `>=22`.
