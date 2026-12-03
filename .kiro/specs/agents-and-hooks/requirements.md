# Requirements: agents-and-hooks

Two custom Kiro agents and two hooks make the repair flow safe by default. The agents read a plate photo and write a repair spec. The hooks run the tests when evidence changes, and stop a repair task list from being written unless the rules said `fits`. This follows `safety.md`, `fit-rules.md`, `tech.md` and `structure.md`. The model proposes; the rules decide.

## User story

As the owner of an unsupported device, I want Kiro to write my repair only for a part that passed the fit rules, so that I never get steps for a part that might not.

## Glossary

- **Agent file**: a Kiro custom agent, a Markdown file with front matter and the prompt as its body.
- **Hook file**: a JSON file with `version` `v1` and a `hooks` array.
- **Repair spec**: the folder `.kiro/specs/repair-<make>-<model>-<part>/`.
- **Recorded verdict**: `verdict.json` in the repair spec folder. It holds the `check_fit` result for the part the repair is about.
- **Gate script**: `scripts/repair-gate.mjs`. It reads a hook event and decides whether a write may go ahead.
- **Staging**: `kiro-staging/agents/` and `kiro-staging/hooks/`. Kiro asks a human before any write into `.kiro/agents` or `.kiro/hooks`. A human moves the staged files unchanged.

## Requirements

### R1. Turntable agent
1. The file `turntable-tech.md` SHALL define an agent named `turntable-tech` for belt-drive turntables.
2. The agent SHALL have these tools only: read, write, and the tools of the `@second-wind` MCP server.
3. The agent SHALL be able to write only under `.kiro/specs/repair-*`. A write anywhere else SHALL be denied by a permission rule.
4. The agent SHALL load `fit-rules.md` and `safety.md` as resources.
5. The prompt SHALL tell the agent, in order: read the plate photo, call `lookup_variant`, call `list_parts`, call `check_fit`, record the verdict, write the repair spec.
6. The prompt SHALL tell the agent never to recommend a part whose verdict is not `fits`, and to treat `unknown` as "evidence missing", saying what is missing and how to get it (usually: photograph the rating plate).
7. The prompt SHALL repeat the safety rules that apply: unplug first, no sealed power supply, no mains wiring, cord or plug, no safety-critical part except by a qualified technician, no supply the plate does not list.

### R2. Grill agent
1. The file `grill-tech.md` SHALL define an agent named `grill-tech` for pellet grills, with the same tools, write limit, resources and call order as R1.
2. The prompt SHALL stress the voltage rule for motors: the auger, fan and igniter are electrical parts, and a motor fits only when its rated range contains the supply range of the exact variant. A missing range is `unknown`, never `fits`.
3. The prompt SHALL say that mains wiring is out of scope, and that a repair that needs it ends with "This repair needs a qualified technician."
4. The prompt SHALL tell the agent that when the device is not in the registry it says so and stops. It SHALL NOT supply facts from memory.

### R3. Fit tests hook
1. The file `fit-tests.json` SHALL run the rules tests and the registry tests when a file is saved under `packages/rules/**` or `packages/registry/**`.
2. The hook SHALL report the test count in the form "N/N tests" (passed over total), and SHALL show failures.
3. The hook SHALL exit non-zero when a test fails.

### R4. Repair gate hook
1. The file `repair-gate.json` SHALL run the gate script before a write to `.kiro/specs/repair-*/tasks.md`.
2. The gate script SHALL read the event as JSON on standard input and find the target path.
3. The gate script SHALL allow, with exit 0, a write to any other path.
4. For a write to a repair `tasks.md`, the gate script SHALL read `verdict.json` in the same folder and allow the write only when the verdict is exactly `fits`.
5. The gate script SHALL block, with a non-zero exit and a plain reason on standard error, when the verdict is `unknown` or `does_not_fit`, or any other value.
6. The gate script SHALL block, with the same exit and a reason, when `verdict.json` is missing, is not valid JSON, has no verdict, or contradicts itself (a check that is `does_not_fit` or `unknown` beside a `fits` verdict).
7. The gate script SHALL block when the recorded verdict says a qualified technician is required, because the repair is then outside what Second Wind guides.
8. FOR a verdict of `unknown`, the reason SHALL say what evidence is missing and how to get it: photograph the rating plate, then run `check_fit` again.
9. The gate script SHALL block when the event cannot be read as JSON. It SHALL NOT allow by default.
10. The gate script SHALL change no file.

### R5. Recorded verdict
1. The agents SHALL write `verdict.json` before `tasks.md`, copying the `check_fit` result and never editing the verdict value.
2. The format SHALL be documented in `design.md`.

### R6. Tests
1. The gate script SHALL have tests that run it as a process with an event on standard input.
2. The tests SHALL show that `fits` passes, and that `unknown` and `does_not_fit` are blocked with a reason on standard error.
3. The tests SHALL cover a missing file, broken JSON, a contradiction, a technician verdict, an unrelated path, and an unreadable event.
4. One property test SHALL show that no verdict other than `fits` is ever allowed.

### R7. Delivery
1. The final agent and hook files SHALL be written to `kiro-staging/agents/` and `kiro-staging/hooks/`, exactly as they should appear under `.kiro/`.
2. The gate script and its tests SHALL live in `scripts/` and `scripts/test/`, and the hook SHALL refer to the script by that path.
3. No file SHALL be written to `.kiro/agents` or `.kiro/hooks`, and nothing SHALL be committed.

### R8. House style
1. No file SHALL contain an em dash, a rival product name or a purchase place.
2. Text SHALL be plain British English.

## Out of scope

A grill device in the registry (no grill facts are added here), changes to `packages/rules`, `packages/registry` or `packages/mcp`, and proof that a human has moved the staged files.
