# Requirements: bootstrap

Set up the Second Wind repository so every later spec has a working base: a monorepo that builds, tests and passes CI.

## User story

As the maintainer, I want an empty but buildable monorepo with tests and CI, so that each feature spec can add code to a base that already works.

## Requirements

### R1. Workspaces
1. The root `package.json` declares npm workspaces for `packages/rules`, `packages/registry`, `packages/mcp`, `apps/web` and `power`.
2. Each workspace has its own `package.json`, a `tsconfig.json` and a placeholder `src/index.ts`.
3. `npm run build` at the root builds every workspace without errors.
4. The placeholders contain no framework code. `apps/web` is not a Next.js app yet.

### R2. TypeScript
1. A shared `tsconfig.base.json` at the root sets `strict: true`, ES modules and a Node 22 target.
2. Every workspace `tsconfig.json` extends the shared file.
3. `npm run typecheck` at the root checks every workspace and passes.

### R3. Test tooling and first tests
1. `vitest` and `fast-check` are installed once, at the root.
2. `packages/rules` has one example test in `test/` that passes.
3. `packages/rules` has one property test in `test/*.property.test.ts` that passes.
4. Test names state the behaviour in plain English.
5. The placeholder code under test is pure: no I/O, no network, no dates, no randomness.

### R4. Root scripts
1. `npm test` at the root runs every test and prints the pass count.
2. `npm run lint` at the root passes on the current code.
3. `npm run typecheck` and `npm run build` exist at the root.

### R5. Continuous integration
1. A GitHub Actions workflow in `.github/workflows/ci.yml` runs on every push and every pull request.
2. It installs with `npm ci`, then runs typecheck, lint and test, in that order, on Node 22.
3. The workflow uses no secrets and does not deploy.

### R6. Repository files
1. `LICENSE` holds the MIT licence text.
2. `CHANGELOG.md` has an "Unreleased" section.
3. `README.md` holds the one-line product description and the commands to build and test.
4. `.gitignore` ignores `node_modules`, build output and env files. It does not ignore `.kiro/`.

### R7. House rules
1. No file contains an em dash.
2. No file names other hackathon entries or rival products.
3. Nothing is committed, pushed or deployed by the build.

## Out of scope
The rules engine itself, the registry schema, the MCP server, the web app, the power content and the hooks. Each has its own spec.
