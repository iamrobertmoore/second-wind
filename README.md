# Second Wind

Second Wind brings abandoned electronics back to life: photograph the rating plate, and it finds the exact variant, checks by explicit rules whether a replacement part fits, and writes the repair as a spec you can follow.

## Commands

```
npm ci
npm run build
npm run typecheck
npm run lint
npm test
```

## Kiro

`.kiro/settings/mcp.json` starts the `second-wind` MCP server from `packages/mcp/dist/index.js`. Run `npm run build` once before Kiro can start it. Its four tools are `lookup_variant`, `list_parts`, `check_fit` and `cite_manual`.

## Power

`power/` is the Kiro power: a manifest, an MCP entry and four skills. See `power/README.md` for the judge path from `git clone` to a written repair spec. `scripts/write-repair-spec.mjs` writes the repair spec from `check_fit` results.
