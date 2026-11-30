# Design: power

## Layout

```
power/
  plugin.json            manifest (R1)
  mcp.json               starts the second-wind server (R2)
  README.md              judge path (R9)
  schema/plugin.schema.json   local schema used by the test (R10)
  skills/
    identify-variant/SKILL.md
    check-fit/SKILL.md
    write-repair-spec/SKILL.md
    add-device-family/SKILL.md
  test/power.test.ts
scripts/
  repair-gate.mjs        unchanged
  write-repair-spec.mjs  the generator (R7)
  test/repair-spec.test.ts   golden-file test (R10.4, R10.5)
```

The placeholder `power/src`, `power/package.json` and `power/tsconfig.json` are deleted. `power` leaves the root `workspaces`, so `npm run build` and `typecheck` no longer visit it. The tests under `power/test` and `scripts/test` run from the root `vitest`.

## Manifest

`plugin.json` carries `$schema`, `name`, `version`, `description`, `author`, `license` and `keywords`. Keywords are the phrases owners type.

The official schema could not be fetched in the build session (no network permission). The test therefore validates against `power/schema/plugin.schema.json`, a local schema that holds only the constraints this repository relies on. It is not a copy of the official one. The README says so.

## MCP entry

Kiro's rule for resolving a relative path in a power's `mcp.json` was not documented where the session could read. The entry does not rely on it:

```
sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null || pwd); exec node "$root/packages/mcp/dist/index.js"'
```

This works when Kiro starts the server with the cloned repository as its working directory, and fails otherwise. The `kiro-cli` test in task 9 records which case holds.

## Generator

`renderRepairSpec(input)` is a pure function. `writeRepairSpec(input, root)` calls it, writes files and asks the gate. The command line is `node scripts/write-repair-spec.mjs <input.json> [--root <dir>]`.

Input:

```
{
  "device": { "make": "Pioneer", "model": "PL-225" },
  "part": "belt",
  "symptom": "Platter does not rotate",
  "outcome": "The platter turns again at the right speed.",
  "planned_check": "<optional, from the case file>",
  "plate": { "photo": "<path>", "printed": { "<label>": "<text>" }, "note": "<optional>" },
  "chosen": "belt-A",
  "candidates": [ { "id": "belt-A", "label": "<short text>", "claims": { "models": [], "part_numbers": [] }, "check": <check_fit result data> } ],
  "procedure": [ { "text": "<step>", "citation": { "manual", "page", "url", "quote" } } ]
}
```

`check` is the `data` the `check_fit` tool returns, passed on unchanged. The generator reads `verdict`, `variant_status`, `part` and `verdict.variant`. It decides nothing about fit.

### Evidence chain (written into design.md of each repair)

```
plate photo ──> printed supply + approval mark ──> variant table (manual page) ──> type
                                                                                  │
parts list (manual page) ──> part number ──> candidate claims ──> checks ──> verdict
```

### Verdict record

`verdict.json` is the chosen candidate's `verdict` object unchanged (`verdict`, `checks`, `variant`, `requiresTechnician`), plus `requires_technician`, a copy of `requiresTechnician`. The gate reads the snake case key, and the tool returns the camel case key. The copy makes the gate's technician block work. The `verdict` value is never edited.

### Gate

Before writing `tasks.md` the generator builds the same event the hook sees (`tool_input.path`) and calls `evaluate` from `scripts/repair-gate.mjs`. If it does not allow, no `tasks.md` is written, the reason is printed, and the exit code is 2. The hook still covers writes made by an agent directly.

### Text rules

The generator replaces any em dash found in registry text with a comma and a space, and never prints a marketplace name. Listing text from case files is not copied: candidates are described by their claims.

### Unknowns

- Fitting steps appear only when `procedure` gives them, each with its citation. With a procedure, routing is whatever the steps say. Without one, the task says UNKNOWN and says where to look.
- The "get the part" task names the chosen candidate and the claim the identity rule matched (a part number or a model). It never asks for a part number the listing did not claim.
- The last task uses `planned_check` when the input has one, and the outcome otherwise.
- A dimension is never printed. If the `dimension` check is skipped, the spec says "Dimensions: UNKNOWN. The manual's parts list gives none. Buy by part number."

## Tests

- `power/test/power.test.ts`: manifest against the local schema; front matter of the four skills; `mcp.json` shape.
- `scripts/test/repair-spec.test.ts`: starts the real server in memory with the real registry, builds input from the PL-225 case file, calls `check_fit` for belts A, B and C, renders, and asserts R10.4. A second group checks that `does_not_fit` and `unknown` write no `tasks.md`.
