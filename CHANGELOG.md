# Changelog

## Unreleased

## 0.1.0 (3 December 2026)
- Submitted to Kiroween 2026. Demo video: https://www.youtube.com/watch?v=b2W44W5wXn4

- Signed verdicts: `check_fit` signs `{ input, verdict, checks }` with an HMAC-SHA256 key kept outside the repository, and the repair gate blocks a `fits` record whose signature is missing, from another key or does not match, so editing the recorded input and the verdict together no longer passes. `verdict.json` for the PL-225 belt is signed again. See `.kiro/specs/signed-verdict/`. A third Kiro run, in `docs/repair-gate-demo.md`, edits the input and the verdict together: the hook blocks it on the signature. The gate also reads the nested result `check_fit` returns, so the agent can save it unchanged.

### Review round 2 (3 December 2026)
- Check a part can work the type out from what the plate prints: type the supply voltage, tick the BEAB mark, and the elimination runs in the browser, step by step. A plate that prints two ranges now leaves the dual-voltage export type RD, in the rules engine and in the MCP tools.
- A mains cord's voltage rating is a ceiling, so the voltage check now asks only that its highest rating reaches the highest supply. Before, a 220 to 240 V cord was wrongly rejected for the export type.
- `docs/repair-gate-demo.md`: the repair gate run inside a real Kiro CLI session on a hand-edited verdict. Kiro tried to write the tasks, the hook blocked the write, and Kiro re-ran the rules and found the edit. Both runs are in `docs/runs/`.
- No "proved" or "proven" left in the specs, agents, steering or design notes. The figures say what the deck and belt cost instead of a saving.

### Review round 1 (2 December 2026)
- The repair gate no longer trusts `verdict.json`. It runs the rules again on the `check_fit` input the record holds and blocks the tasks unless they still say fits. `check_fit` now echoes its input so the record can hold it.
- A model-name claim with no part number now says a part-number match would be stronger. "Proven to fit" is gone from the site: it says no rule found a reason the part does not fit, and lists the checks the manual has no data for.
- The variant step for a dual-voltage type now says why it is removed: its plate would print both ranges.
- The voltage check names both ranges of a dual-voltage type (110 to 127 V or 220 to 240 V) instead of one span that hid the gap.
- The PL-225 repair records what happened: tasks ticked as done, two marked not needed (this deck has no dust cover or platter mat), the photo after the repair, and a check that was actually run (the platter turns when the tonearm is swung in).
- The home page says plate reading happens in Kiro, and the figures say the £35 covers the deck and the belt.
- The grill agent is described as the pattern for a second device family, since no grill is in the registry yet.

### 2 December 2026
- Belt A fitted with the manual's eight steps; the platter turns again. New plate photo with the BEAB mark, real photo of the deck on the home page.
- Design review of the evidence card, the check page, the Kiro guide and the secondary pages.
- The home drawing stays in view when a check result grows the column.

### 30 November 2026
- Monorepo with tests and CI.
- Device registry with cited facts and JSON schemas.
- Rules engine: five fit rules (voltage, identity, connector, dimension, supply source) and variant inference from the plate, with property-based tests.
- The `second-wind` MCP server for Kiro (`lookup_variant`, `list_parts`, `check_fit`, `cite_manual`).
- Per-family agents, the fit-tests hook and the repair gate hook.
- The `second-wind` power and the repair-spec generator, using the manual's own belt-fitting steps.
- The website, restyled as a numbered repair booklet with a drawing for every move, after three design review rounds.
