# Design: registry

## Layout

```
packages/registry/
  schema/device.schema.json
  schema/case.schema.json
  devices/<make>-<model>.json
  cases/<name>.json
  src/types.ts      types for devices and cases
  src/validate.ts   pure: ajv validators, isUnverified, rulesView
  src/load.ts       Node only: reads folders, calls validate
  src/index.ts      exports
  test/registry.test.ts
```

## Choices

- Validator: `ajv` (draft 2020-12 build). It is the one new dependency, added to `packages/registry`. A hand-written validator would drift from the schema.
- The schema files are the source of truth. `validate.ts` imports them as JSON so the pure part also runs in the browser. Only `load.ts` uses `node:fs`.
- Entry points: `@second-wind/registry` is browser-safe (types, validators, `rulesView`). `@second-wind/registry/load` is the Node loader. `rootDir` is the package root so the schemas are emitted to `dist/schema/`; `main` is `dist/src/index.js`.
- A fact counts as UNVERIFIED for `rulesView` when its own `status` or its citation's `status` starts with "UNVERIFIED", or its citation is missing or has a null page.
- Citation rule: `variant`, `part` and `supplySource` require `citation`, unless `status` starts with "UNVERIFIED" (expressed with `if`/`then`/`else`). One seed fact (PS-LX56 `supplySource`) is UNVERIFIED and has no citation, so the exception is needed to keep the data exactly as given.
- `rulesView` drops UNVERIFIED variants and parts. An UNVERIFIED `supplySource` is replaced by `undefined`, so the rules see "no data" rather than a guess. A missing supply source reads as unknown, never as standalone.
- Case files are the owner's evidence (photo, observations), so only their manual quotes carry URLs. The schema does not demand a citation on plate readings.
- Unknown extra keys (`_notes`, `drive`, `note`) are allowed so seed data stays unchanged.
