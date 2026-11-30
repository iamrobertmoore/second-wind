# Design: repair-accuracy

## Registry (R2, R3)

`device.schema.json` gains an optional top-level `procedures` array. A procedure is a fact: `name`, `steps` (at least one string) and a `citation`, so an uncited procedure fails the schema, and an UNVERIFIED one is dropped by `rulesView` like any other fact. `Procedure` and `VerifiedProcedure` join the registry types, and `RulesDevice.procedures` carries the verified ones.

`case.schema.json` gains an optional `planned_check` string. `RepairCase.planned_check` follows.

The rules engine does not change. Procedures are not a rule input.

## MCP (R2.4)

`cite_manual` finds procedures whose name has every word of the topic, or all of them for the topic `procedures`. When one is found, the answer carries `procedures`: `name`, numbered `steps` and a `citation`. The existing `citations` field stays. The procedure names are listed in `topics` when a topic is not found.

## Generator (R1, R2, R3)

`scripts/write-repair-spec.mjs` keeps its input shape and adds `planned_check`.

- `getPartTask` reads the identity check's summary (`The listing claims model PL-225 ...` or `... part number PEB1060 ...`) to find the claim kind and value. It decides nothing. If the summary has an unexpected shape, the task names the candidate and gives the manual's part, and asks for no packaging text.
- A procedure in the input becomes one task per step, each with `cite()`, so the page is shown. The routing task is written only when there is no procedure.
- The last task uses `planned_check`, else the outcome. The requirements file prints the planned check under the outcome.

## Website (R4.3)

`buildCaseView` adds `fitting` (the verified procedures whose name has every word of the part's description) and `plannedCheck`. The repair page gets a section "Fitting the belt" with the numbered steps and the citation link, and shows the planned check under the outcome. The list of tasks from `tasks.md` stays.

## Regeneration (R4.1)

A throwaway script starts the built MCP server over the in-memory transport, calls `check_fit` for belts A, B and C with the case plate, calls `cite_manual` for the belt, and passes the answers to `writeRepairSpec`. The script is deleted afterwards. The test in `scripts/test/repair-spec.test.ts` does the same in memory and compares the result with the committed files.

## Known limit

The repair gate matches `.kiro/specs/repair-*/tasks.md`, so it also covers this feature spec, named `repair-accuracy`. It blocked the write of `tasks.md` because the folder holds no `verdict.json`. This spec repairs no device, so it has no verdict, and a fake one would defeat the gate. The gate is a safety control and is not changed here. The task list is recorded in the build report instead. A later spec can rename this folder (for example `spec-repair-accuracy`) or narrow the gate to folders named after a device.
