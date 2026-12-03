# Requirements: fit-gaps

Three gaps found while building Second Wind. Each one stopped the hero case, the PL-225 belt, from reaching a correct answer. This spec follows `fit-rules.md`, `safety.md` and `tech.md`.

## User story

As the owner of a Pioneer PL-225 whose plate prints no type letters, I want the belt checked by the rules, so that a belt that traces to the manual says `fits`, a generic belt is rejected, and I can see what is ordered and what runs.

## Glossary

- **Part kind**: `electrical` or `mechanical`. A rubber drive belt is mechanical. A motor assembly and a mains cord are electrical.
- **Plate evidence**: what the owner read from the rating plate: a printed type code, or a printed supply range, a printed frequency and approval marks with their markets.
- **Variant status**: `confirmed` (type printed), `inferred` (worked out by elimination) or `unknown`.

## Requirements

### R1. Voltage applies to electrical parts only
1. The rules engine's `Part` and `Candidate` types SHALL each carry an optional `kind` of `electrical` or `mechanical`. A missing kind SHALL mean `electrical`.
2. WHEN the part is mechanical, the voltage check SHALL be `skipped` with the summary `mechanical part: no electrical rating`.
3. A part is mechanical WHEN the manual's part says `mechanical`, or WHEN no manual part is given and the candidate says `mechanical`.
4. WHEN the manual's part is electrical, the voltage check SHALL run exactly as before, whatever kind the listing claims. A seller's label SHALL NOT remove the voltage check from an electrical part.
5. A skipped voltage check SHALL NOT change the verdict. The verdict SHALL be the combination of the other checks, and SHALL still be `unknown` while the variant is unknown.
6. Electrical parts SHALL keep today's voltage behaviour: containment, `unknown` when the rating or the variant is missing, and the wording "inferred from the plate".
7. The registry schema SHALL require `kind` on every part. The PL-225 belt PEB1060 SHALL be `mechanical`. The motor assembly PYY1047 and the AC power cord PDG1012 SHALL be `electrical`.
8. `fit-rules.md` SHALL say that voltage applies to electrical parts only.
9. The registry adapters in `packages/mcp` and `apps/web` SHALL pass the part kind to the rules engine unchanged.

### R2. check_fit and lookup_variant accept plate evidence
1. `check_fit` and `lookup_variant` SHALL accept either `type_code` or `plate`. `plate` holds a printed supply range, a printed frequency and approval marks, each mark with its market. At least one of the two SHALL be given.
2. WHEN `type_code` is given, the tools SHALL resolve the variant as they do today, and SHALL say that the plate evidence was not used if both were given.
3. WHEN only `plate` is given, the tools SHALL resolve the variant with the rules engine's `resolveVariant`. The server SHALL NOT eliminate types itself.
4. The answer SHALL carry the variant status (`confirmed`, `inferred` or `unknown`) and every elimination step with its evidence, the types removed, the types left and the manual citation.
5. WHEN more than one type is left, or none, the status SHALL be `unknown`, the answer SHALL say which types are left and what is missing, and `check_fit` SHALL NOT return `fits`.
6. The manual's variant table gives no frequency for the PL-225, so a printed frequency SHALL be recorded in the answer and SHALL NOT remove any type.
7. `check_fit` SHALL accept `kind` in the candidate, and SHALL pass it to the rules engine.
8. Input errors SHALL stay in plain owner language.

### R3. Today's facts in the PL-225 case file
1. `observed.motor` SHALL read `runs: the motor pulley turns when the tonearm is moved inward (owner's video, 30 Nov 2026)`.
2. Belt A SHALL gain status `ordered`, date `2026-11-30` and expected delivery `2026-12-01` to `2026-12-02`.
3. Belts A, B and C SHALL be kind `mechanical`.
4. Every other existing fact in the file SHALL stay.
5. The case schema SHALL describe the new fields, with `kind` required on each candidate part.
6. No file SHALL name a marketplace or a seller.
7. The website SHALL show what was observed, with the motor as running, and SHALL show belt A as ordered with its dates.
8. The website SHALL show belts A and B as `fits` with the voltage check `skipped` and its reason.

## Correctness properties (fast-check)

1. **Mechanical parts skip voltage.** For any mechanical candidate, the voltage check is skipped, and the verdict equals the combination of the other checks, whatever voltage the listing claims.
2. **Electrical voltage is unchanged.** For electrical parts, voltage containment, the wrong-voltage rule and the unknown cases still hold. The existing voltage properties stay.
3. **A label cannot remove a voltage check.** For any candidate claiming `mechanical` against an electrical manual part, the voltage check is not skipped.
4. **Plate inference through the tool equals the engine.** For any plate evidence, the tool's variant resolution equals `resolveVariant` on the same evidence.

## Seed examples (real data)

- The real plate (`case-pioneer-pl-225-unit-1.json`): 220-240V~, 50, 60Hz, BEAB Approved, no type letters. It infers WB in two steps: the range removes RD, the BEAB mark removes WEM.
- Belt A (claims PL-225, mechanical) fits. Belt B (claims PEB1060, mechanical) fits. Belt C (generic, no claims) does not fit.

## Out of scope

Fault diagnosis, ordering, the repair spec text, and any new rule. The combination in `fit-rules.md` does not change.
