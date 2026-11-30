---
inclusion: always
---
# Structure

```
.kiro/steering/      these files
.kiro/specs/         one spec per product feature, plus one spec per repair: repair-<make>-<model>-<part>/
.kiro/hooks/         rule-test hook, repair-gate hook
.kiro/agents/        turntable-tech.md, grill-tech.md
packages/rules/      src/{types,rules/*,verdict}.ts, test/*.test.ts, test/*.property.test.ts
packages/registry/   schema/*.json, devices/<make>-<model>.json
packages/mcp/        src/server.ts, src/tools/*.ts
apps/web/            app/, components/, lib/
power/               plugin.json, mcp.json, skills/<name>/SKILL.md
examples/plates/     sample plate photos used in the judge path
docs/                public write-up material
```

- One rule per file in `packages/rules/src/rules/`, named after the rule (`voltage.ts`, `part-number.ts`, ...).
- Device files are named `<make>-<model>.json` in lower case with hyphens.
- Repair specs are named `repair-<make>-<model>-<part>`.
- Public files never mention where a device was bought.
