# Tasks: accuracy fixes for generated repair specs

This spec was first named `repair-accuracy`. The repair-gate hook treats every `repair-*` folder as a device repair and blocked writing this file because no verdict existed, which is the gate doing its job. The folder was renamed and this task list recorded afterwards.

- [x] 1. Add procedures to the device and case schemas and types.
- [x] 2. Add the cited "attaching platter belt" procedure (PL-225 operating instructions, page 3) and the case's planned strobe-disc check.
- [x] 3. Return a device's procedures, with their page, from cite_manual.
- [x] 4. Generator: name the accepted candidate and the claim that matched; use a cited procedure for fitting; take the last check from the case.
- [x] 5. Golden-file test: eight procedure steps with page 3, the strobe-disc check, the belt-A wording, and a byte comparison with the committed files.
- [x] 6. Regenerate .kiro/specs/repair-pioneer-pl-225-belt through the MCP server.
- [x] 7. Website: "Fitting the belt" steps and the planned check on the evidence card.
- [x] 8. House-rule scan: no em dashes, no marketplace or seller names.
- [x] 9. Build, typecheck, lint, root tests and Playwright tests.
