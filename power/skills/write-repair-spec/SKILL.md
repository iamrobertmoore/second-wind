---
name: write-repair-spec
description: Write the repair as a Kiro spec (requirements, design, tasks) for a part that passed the fit rules, safety first, ending with the device working. Use after check-fit when the owner has a part with a fits verdict.
---

# Write the repair spec

The result is the folder `.kiro/specs/repair-<make>-<model>-<part>/`, lower case with hyphens, for example `repair-pioneer-pl-225-belt`. It takes under two minutes.

## Before you start

- The chosen part's verdict must be exactly `fits`. If it is `unknown` or `does_not_fit`, stop. Say what is missing or which rule rejected it. The repair-gate hook blocks `tasks.md` otherwise.
- If the repair needs a sealed power supply, mains wiring, a mains cord or plug, or soldering on the mains side, write only "This repair needs a qualified technician." and stop. Nothing else is written.

## Steps

1. Collect: make, model, the plate photo path, what the plate prints, the symptom in the owner's words, and the outcome (the symptom no longer occurs).
2. Take the `check_fit` result for each candidate you compared, unchanged.
3. Write an input file outside the repository tree, or in the system temporary folder, as described in `scripts/write-repair-spec.mjs`:
   - `device`, `part`, `symptom`, `outcome`;
   - `plate` with `photo` (the path) and `printed` (what the plate prints);
   - `chosen`, the id of the candidate to repair with;
   - `candidates`, each with `id`, a short `label`, its `claims`, and the whole `check_fit` data as `check`;
   - `procedure`, only fitting steps the manual actually gives, each with its citation. Get them from `cite_manual` (its `procedures` field), not from memory;
   - `planned_check`, the case file's planned check, when it has one. The last task uses it.
4. Run `node scripts/write-repair-spec.mjs <input.json>` from the repository root.
5. Pass the `check_fit` data exactly as it came back, signature included. The script copies the signature into `verdict.json` unchanged and never makes one. It writes `verdict.json`, `requirements.md` and `design.md`, then asks the repair gate before it writes `tasks.md`. If the gate blocks, tell the owner the gate's reason.
6. Read the written files back to the owner:
   - safety requirements come first, and the first task is to unplug the device from the mains;
   - the variant is shown as "confirmed" or "inferred from the plate", with every step;
   - each candidate is accepted or rejected, with the rule and the citation;
   - anything the manual does not give is marked UNKNOWN. Name each one, for example belt routing when the manual has no drawing.
7. Delete the input file if you made one inside the repository.

## Never

- Never write `tasks.md` by hand around the script when the verdict is not `fits`.
- Never invent a dimension, a routing or a step. If it is not in the manual, it stays UNKNOWN.
- Never edit the verdict.
- Do not give electrical safety advice beyond the safety rules. Point to the manual and to a qualified technician.
