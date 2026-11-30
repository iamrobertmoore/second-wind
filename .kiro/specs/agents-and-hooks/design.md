# Design: agents-and-hooks

## Layout

```
kiro-staging/
  agents/turntable-tech.md      moves to .kiro/agents/
  agents/grill-tech.md          moves to .kiro/agents/
  hooks/fit-tests.json          moves to .kiro/hooks/
  hooks/repair-gate.json        moves to .kiro/hooks/
scripts/
  repair-gate.mjs               gate script (no dependencies, Node 22)
  test/repair-gate.test.ts      process tests and one property test
```

## Recorded verdict

Each repair spec folder holds `verdict.json`, written by the agent from the `check_fit` result before it writes `tasks.md`.

```json
{
  "verdict": "fits",
  "device": { "make": "Pioneer", "model": "PL-225" },
  "part": { "part_number": "PEB1060", "description": "Belt" },
  "variant_status": "inferred",
  "requires_technician": false,
  "checks": [
    { "rule": "identity", "result": "fits", "citations": [{ "manual": "ARP1552", "page": "6" }] }
  ]
}
```

- `verdict`: `fits`, `does_not_fit` or `unknown`, copied from `check_fit` unchanged.
- `requires_technician`: copied from the verdict's `requiresTechnician`.
- `checks`: copied from the verdict. Each `result` is `fits`, `does_not_fit`, `unknown` or `skipped`.
- Other fields are for the reader and are ignored by the gate.

The file is a record, not a proof. An agent that can write the folder can write a false file. The gate catches a missing file, a wrong value and a self-contradicting file. The agent's prompt forbids editing the value, and a reviewer sees the file in the diff. A stronger check would need the gate to call the rules engine itself, which needs the plate evidence. That is left for a later spec.

## Gate script

`scripts/repair-gate.mjs` exports `evaluate(event, readText)` and runs as a command.

- Input: the hook event as JSON on standard input. The target path is `tool_input.path`, or `file_path` or `filePath` if those are used. A relative path is resolved against the event's `cwd`, or the process directory.
- Target test: the resolved path ends in `/.kiro/specs/repair-<name>/tasks.md`. Anything else exits 0. The script filters by path itself, so a wrong `matcher` cannot let a repair write through.
- `evaluate` returns `{ allow: true }` or `{ allow: false, reason }`. It reads only through `readText`, so it has no other I/O. The command wrapper reads standard input, reads `verdict.json`, writes the reason to standard error and sets the exit code: 0 to allow, 2 to block.
- Blocks, in order: unreadable event, unreadable file, bad JSON, no verdict, verdict not `fits` (with the `unknown` text below), contradicting check, technician required.
- The `unknown` reason: "The verdict for this part is unknown. The evidence is missing. Photograph the rating plate, then run check_fit again."

## Hooks

Both files use `"version": "v1"`.

- `repair-gate.json`: trigger `PreToolUse`, matcher `fs_write`, action `node scripts/repair-gate.mjs`, timeout 10. Kiro passes the event on standard input. Exit 0 allows. Any other exit blocks, and standard error goes to the agent.
- `fit-tests.json`: two hooks on `PostFileSave`, one with matcher `packages/rules/**`, one with `packages/registry/**`. Each runs vitest for both packages and prints the "Test Files" and "Tests" lines, then exits with vitest's code. The lines give "N passed (N)", which is the count. Two hooks are used because a single matcher with two globs is not documented in the schema given to this run.

## Agents

Markdown, front matter then prompt body.

- `tools`: `["read", "write", "@second-wind"]`. `includeMcpJson` is true so the `second-wind` server from `.kiro/settings/mcp.json` is available.
- `resources`: `file://.kiro/steering/fit-rules.md` and `file://.kiro/steering/safety.md`.
- `permissions.rules` (same shape as `.kiro/agents/builder.json`): `fs_read` allowed; `fs_write` allowed for `.kiro/specs/repair-*/**` only.
- Prompt order: read the plate photo, `lookup_variant`, `list_parts`, `check_fit`, write `verdict.json`, then `requirements.md`, `design.md` and `tasks.md` of the repair spec.
- `grill-tech` differs in its device words, the motor voltage paragraph, and the mains wiring paragraph. It also says to stop when the device is not in the registry.

## Not verified here

The exact matcher syntax, the tool names (`fs_write`, `write`) in the event, and the field name of the path were taken from the schema in the task notes. The gate script accepts three path field names to lower the risk. The demonstrations in tasks 8 and 9 run the script with hand-made events and does not run it inside Kiro.
