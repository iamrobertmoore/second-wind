# Design: fit-gaps

## Part kind (R1)

`packages/rules/src/types.ts`: `export type PartKind = "electrical" | "mechanical"`. `Part.kind?` and `Candidate.kind?`. Optional, so existing callers and the Sony devices keep today's behaviour.

`voltage.ts` starts with one test:

```ts
const mechanical = part?.kind === "mechanical" || (part?.kind === undefined && candidate.kind === "mechanical");
```

When true it returns `{ rule: "voltage", result: "skipped", summary: "mechanical part: no electrical rating", citations: [] }`. This comes before the variant test, so a mechanical part never asks for a plate photograph about voltage. `decide` already forces the verdict to `unknown` while the variant is unknown, so no belt is recommended before the plate is read.

Decision: the manual's part decides. A listing can say `mechanical` only when there is no manual part to ask. Otherwise a seller could label a mains cord "mechanical" and remove its voltage check (`safety.md` rules 3 and 4).

Registry: `part.kind` is required in `device.schema.json` (enum). `Part.kind` is added to the registry types. The adapters in `packages/mcp/src/catalogue.ts` and `apps/web/lib/adapter.ts` copy it.

## Plate evidence in the tools (R2)

`schemas.ts` adds `plateField` and makes `typeCodeField` optional for both tools. The plate shape:

```ts
{ supply_volts?: { min; max }, frequency_hz?: { min; max }, approval_marks?: { mark; market }[] }
```

A shared helper `resolvePlate(entry, type_code, plate)` in `packages/mcp/src/plate.ts` builds the rules engine's `PlateEvidence`, calls `resolveVariant`, and returns the resolution plus notes. It does no elimination.

- Both given: the type code is used, and a note says the plate evidence was not used.
- Neither given: an owner-language error asks for the type letters or what the plate prints.
- Frequency: recorded in the answer under `plate_read`, not used, because the manual's variant table has no frequency for the PL-225.

`lookup_variant` result for a plate: `{ status: "resolved", device, variant_status, variant?, steps, types_left, plate_read, message }`. A type code that is found keeps `status: "found"` and gains `variant_status: "confirmed"`.

`check_fit` already returns `verdict.variant` with `status` and `steps`. It gains `variant_status` and `plate_read` at the top level for plate input, and the `kind` of the candidate.

## Case file and website (R3)

`case.schema.json`: candidate part gains `kind` (required enum), `status` (enum `ordered`, `delivered`, `fitted`), `status_date` and `expected_delivery` (`from`, `to`, dates). `RepairCase` types follow.

`apps/web/lib/case-view.ts` passes `kind` to the engine, adds `observations` (each observed entry as text), `motor` (`running` when the text starts with `runs`, else `unknown`) and per candidate `order` (status and dates, or none). The repair page renders an "What was seen" section and the order line on the card. Dates are formatted by a small pure function with no `Date`, so the build output does not depend on a time zone.

The Playwright test opens `/repairs/pioneer-pl-225-unit-1` and checks the motor line, belt A as ordered, belts A and B as fits, and the voltage reason.
