# Requirements: power

Second Wind ships as a Kiro power in `power/`, in the Agent Plugins layout. It bundles the `second-wind` MCP server and four skills. One of them, `write-repair-spec`, writes the repair as a Kiro spec. This follows `product.md`, `safety.md`, `fit-rules.md`, `tech.md`, `structure.md` and `house-style.md`. The model proposes; the rules decide.

## User story

As the owner of an unsupported device, I want to install one power, give Kiro a photo of my rating plate, and get a repair spec for a part that passed the fit rules, so that I can follow it without being an expert.

## Glossary

- **Power**: the folder `power/`. It holds `plugin.json`, `mcp.json`, `skills/<name>/SKILL.md` and `README.md`.
- **Skill**: a `SKILL.md` file with `name` and `description` front matter, then numbered steps.
- **Judge path**: the steps in the README from `git clone` to a written repair spec.
- **Repair spec**: the folder `.kiro/specs/repair-<make>-<model>-<part>/`.
- **Verdict record**: `verdict.json` in the repair spec folder, the `check_fit` result for the chosen part.
- **Generator**: `scripts/write-repair-spec.mjs`. It turns `check_fit` results into the repair spec.
- **Gate**: the repair-gate hook (`scripts/repair-gate.mjs`). Its behaviour does not change.

## Requirements

### R1. Plugin manifest
1. `power/plugin.json` SHALL set `$schema` to `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`.
2. It SHALL set `name` to `second-wind`, and give `version`, `description`, `author` and `license` `MIT`.
3. Its `keywords` SHALL include "will this part fit", "rating plate", "service manual", "replacement belt", "spares or repairs" and "old turntable".
4. The description and keywords SHALL use no em dash, no rival product name and no place of purchase.

### R2. MCP server entry
1. `power/mcp.json` SHALL define a server `second-wind` that runs `packages/mcp/dist/index.js` from the cloned repository.
2. The entry SHALL NOT contain a path to any one person's machine.
3. How Kiro resolves a relative path for a power's server SHALL be tested with `kiro-cli`, and the result written in the README. What could not be tested SHALL be said.
4. The four tools `lookup_variant`, `list_parts`, `check_fit` and `cite_manual` SHALL be auto-approved. They only read.

### R3. Skill `identify-variant`
1. The skill SHALL read the rating plate photo and note what it prints: type letters if any, supply range, frequency, approval marks with their markets.
2. It SHALL call `lookup_variant`, with `type_code` when the plate prints it, and with `plate` when it does not.
3. It SHALL state the variant as "confirmed" (printed) or "inferred from the plate", and show every elimination step with its citation.
4. It SHALL stop with "unknown" and say how to get the missing evidence (photograph the rating plate) when more than one type is left.
5. It SHALL say when an inference rests on an approval mark, which is outside the manual.

### R4. Skill `check-fit`
1. The skill SHALL call `check_fit` once for each candidate part, with `candidate.part` set and only the claims the listing makes.
2. It SHALL explain each check in plain English with its manual, page and quote, and say that a listing's claim is the seller's statement.
3. It SHALL report the verdict unchanged. `unknown` SHALL be reported as "evidence missing", with how to get it. It SHALL never be treated as `fits`.
4. It SHALL recommend only a part whose verdict is `fits`, and it SHALL NOT recommend a part marked safety-critical except to a qualified technician.

### R5. Skill `write-repair-spec`
1. The skill SHALL take a confirmed or inferred variant and the `check_fit` results, and run the generator.
2. It SHALL refuse to start when the chosen part's verdict is not `fits`.
3. It SHALL state that when the repair needs a sealed power supply, mains wiring, a mains cord or plug, or soldering on the mains side, the answer is "This repair needs a qualified technician." and nothing else is written.
4. It SHALL tell the owner what the generator wrote and which items are marked unknown.

### R6. Skill `add-device-family`
1. The skill SHALL add `packages/registry/devices/<make>-<model>.json`, in lower case with hyphens, from a service manual, with a citation (manual, page, URL) on every fact.
2. It SHALL mark any fact it cannot cite as UNVERIFIED and never invent one.
3. It SHALL add a custom agent for the family in `.kiro/agents/`, based on `turntable-tech` or `grill-tech`, without changing those two files.
4. It SHALL follow `tech.md` on manuals: store citations and short quotes only, never download a manual in bulk, respect `robots.txt`, and never go past a bot check.
5. It SHALL run the registry tests and report the count.

### R7. Repair spec generation
1. Given a confirmed or inferred variant and the `check_fit` results, the generator SHALL write `requirements.md`, `design.md`, `tasks.md` and `verdict.json` in `.kiro/specs/repair-<make>-<model>-<part>/` in under two seconds on a laptop. The skill as a whole SHALL take under two minutes.
2. The folder name SHALL be lower case with hyphens.
3. `requirements.md` SHALL hold, in this order:
   1. safety requirements first, including "unplug the device from the mains, and keep it unplugged until the reassembly step says otherwise";
   2. the variant, with the plate photo path, the manual's variant table citation, and the label "confirmed" or "inferred from the plate" with every step;
   3. one requirement per candidate part, accepted or rejected, quoting the rule and its citation;
   4. the outcome: "the original symptom no longer occurs".
4. `design.md` SHALL hold the evidence chain from plate to manual page to part as a short diagram, and the checks table.
5. `tasks.md` SHALL hold numbered, checkable steps for a non-expert. The first is the unplug step. The last is a check that the device works.
6. A fact the manual does not give, such as belt routing without a drawing or any dimension, SHALL be written as UNKNOWN with how to find it. The generator SHALL NOT invent it.
7. The generator SHALL write `verdict.json` before `tasks.md`, copying the verdict, checks and `requiresTechnician` unchanged.
8. The generator SHALL NOT write `tasks.md` when the chosen part's verdict is not `fits`. It SHALL ask the gate script and print the gate's reason.
9. The generated text SHALL contain no em dash, and no marketplace or seller name.

### R8. Repair-gate hook
1. The repair-gate hook SHALL keep blocking a write to a repair `tasks.md` unless `verdict.json` beside it says `fits`.
2. The hook and `scripts/repair-gate.mjs` SHALL NOT change in behaviour in this work.

### R9. Judge path
1. `power/README.md` SHALL give: `git clone`, build the repository, `kiro-cli powers install ./power`, give Kiro the example plate, ask whether the belt fits.
2. The example plate SHALL be `examples/plates/pioneer-pl-225-wb.jpg`. No photo is in the repository yet, so the README SHALL say to supply a photo there, or to use the plate fields in `packages/registry/cases/case-pioneer-pl-225-unit-1.json`.
3. The target SHALL be under five minutes from clone to a written repair spec. The README SHALL say how long each step takes only if it was measured.

### R10. Tests
1. A test SHALL validate `plugin.json` against a JSON Schema, and check `$schema` is the URL in R1.1.
2. A test SHALL check that every `SKILL.md` has `name` and `description` front matter, that `name` equals the folder name, and that all four skills exist.
3. A test SHALL check that `mcp.json` defines `second-wind` and holds no absolute path.
4. A golden-file test SHALL build the repair spec from real registry data only: the PL-225 case file and device file, through the real `check_fit` tool. It SHALL assert:
   1. type WB, inferred in two steps;
   2. part `PEB1060`;
   3. the generic belt (belt-C) rejected, with the `identity` rule and the ARP1552 citation;
   4. an accepted belt that claims the PL-225;
   5. the first task is the unplug step;
   6. no em dash, and no marketplace or seller name;
   7. UNKNOWN for belt routing and belt dimensions.
5. A test SHALL show the generator writes no `tasks.md` for a `does_not_fit` or `unknown` verdict.

### R11. Repository layout
1. The placeholder TypeScript package in `power/` (`src`, `package.json`, `tsconfig.json`) SHALL be removed, and `power` removed from the root `workspaces`.
2. `npm run build`, `typecheck`, `lint` and `npm test` SHALL pass.
