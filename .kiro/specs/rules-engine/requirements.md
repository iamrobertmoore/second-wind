# Requirements: rules-engine

The rules engine in `packages/rules` decides whether a part fits a device. The model proposes; these rules decide. It follows `fit-rules.md` and `safety.md`.

## User story

As the owner of an unsupported device, I want a part checked against my exact variant by explicit rules, so that I only order a part no rule has found a reason to reject, and I see the manual page behind every answer.

## Glossary

- **Variant**: one row of the manual's variant table, for example type WB (United Kingdom, AC 220 to 240 V).
- **Plate evidence**: what was read from the rating plate photo: a printed type code, a printed supply range, approval marks.
- **Candidate**: a part offered for sale. Its claims are the seller's statements, not measurements.
- **Check**: the result of one rule, with evidence.
- **Verdict**: the combined result: `fits`, `does_not_fit` or `unknown`.

## Requirements

### R1. Types
1. The package SHALL export the types `Device`, `Variant`, `Part`, `Candidate`, `Citation`, `Check` and `Verdict`.
2. A `Variant` SHALL hold a type code, a supply range in volts, a frequency range in hertz, its markets, its approval marks and a `Citation`.
3. A `Candidate` SHALL hold its claims: model names, part numbers, rated range in volts, connector and dimensions. Every claim is optional.
4. A `Citation` SHALL hold the manual reference, the page, the URL and an optional short quote.
5. A `Check` SHALL hold the rule name, a result of `fits`, `does_not_fit`, `unknown` or `skipped`, a one-line explanation and its citations.
6. A `Verdict` SHALL hold the combined result, every check including skipped ones, and the variant status.

### R2. Purity
1. The package SHALL contain only pure functions: no I/O, no network, no model calls, no dates and no randomness.
2. The package SHALL run unchanged in Node 22 and in the browser, and SHALL import no Node built-in module.

### R3. Variant resolution
1. WHEN the plate evidence holds a printed type code that is in the manual's variant table, the system SHALL return status `confirmed` for that variant.
2. WHEN no type code is printed and the plate evidence holds a printed supply range or an approval mark, the system SHALL start from every type in the variant table and remove each type that the evidence rules out.
3. WHEN exactly one type remains after elimination, the system SHALL return status `inferred` for that type.
4. WHEN zero or two or more types remain, the system SHALL return status `unknown`.
5. WHEN the plate evidence holds nothing usable, the system SHALL return status `unknown` and SHALL NOT infer a variant, even if the table has one row.
6. WHEN the printed type code is not in the variant table, the system SHALL return status `unknown`.
7. The system SHALL return every elimination step with the evidence used and the type codes it removed.
8. A printed supply range SHALL rule out each type whose supply range does not contain it.
9. An approval mark tied to one market SHALL rule out each type that does not serve that market.

### R4. Rules
1. Each rule SHALL be a pure function that takes the fit context and returns a `Check` with evidence.
2. The package SHALL have five rules, one per file in `src/rules/`: `voltage`, `identity`, `connector`, `dimension`, `supply_source`.
3. WHEN a rule has no data to work on, it SHALL return `skipped`, never `fits`.
4. WHEN the data a rule needs is partly missing, it SHALL return `unknown`.

### R5. Voltage rule
1. IF the variant status is `unknown`, THEN the voltage check SHALL be `unknown` and SHALL say that the plate must be photographed.
2. IF the part's rated range is missing or invalid, THEN the voltage check SHALL be `unknown`.
3. WHEN the part's rated range contains the device's supply range for its variant, the voltage check SHALL be `fits`.
4. WHEN the part's rated range does not contain it, the voltage check SHALL be `does_not_fit`.
5. WHEN the variant status is `inferred`, the check text SHALL say "inferred from the plate", never "printed".

### R6. Identity rule
1. WHEN the candidate claims the part number the manual lists, the identity check SHALL be `fits` and SHALL say which claim matched.
2. WHEN the candidate claims the device's exact model, or a model the manual names as sharing the part, the identity check SHALL be `fits` and SHALL say which claim matched.
3. WHEN the candidate claims none of these, the identity check SHALL be `does_not_fit`.
4. Part numbers and model names SHALL be compared after removing case, spaces and hyphens, and in no other way.
5. The check text SHALL say that a listing's claim is the seller's statement, not a measurement.
6. WHEN the manual lists no part, the identity check SHALL be `skipped`.

### R7. Connector rule
1. WHEN the manual gives no connector, the connector check SHALL be `skipped`.
2. WHEN the manual gives a connector and the candidate gives none, the check SHALL be `unknown`.
3. WHEN the connector type, and the pin count where the manual gives one, are equal, the check SHALL be `fits`; otherwise `does_not_fit`.

### R8. Dimension rule
1. WHEN the manual gives no dimension, the dimension check SHALL be `skipped`. The system SHALL NOT invent a dimension.
2. WHEN the candidate omits a dimension the manual gives, the check SHALL be `unknown`.
3. WHEN every stated dimension is within its stated tolerance, the check SHALL be `fits`; WHEN any is outside, `does_not_fit`.

### R9. Supply source rule
1. WHEN the manual says the device is supplied from another unit, the supply source check SHALL be `does_not_fit` for a standalone revival, with the manual citation.
2. WHEN the manual says nothing of the kind, the check SHALL be `skipped`.

### R10. Combination (fixed)
1. WHEN any check is `does_not_fit`, the verdict SHALL be `does_not_fit`.
2. OTHERWISE, WHEN any check is `unknown`, the verdict SHALL be `unknown`.
3. OTHERWISE, WHEN at least one check is `fits`, the verdict SHALL be `fits`.
4. Skipped checks SHALL be listed in the verdict and ignored in the combination.
5. WHEN there are no checks, or all are skipped, the verdict SHALL be `unknown`, because nothing was checked.

### R11. Evidence
1. A check with `fits` or `does_not_fit` and no complete citation SHALL be turned into `unknown`.
2. A citation is complete when its manual, page and URL are not blank.

### R12. Variant gate
1. WHILE the variant is not `confirmed` or `inferred`, the voltage check SHALL be `unknown` and the verdict SHALL NOT be `fits`.

### R13. Safety
1. WHEN the part is marked safety-critical, the verdict SHALL say that a qualified technician is required.
2. The package SHALL NOT return a recommendation of any kind. A part is only recommendable when the verdict is `fits`.

## Correctness properties (fast-check)

Each property is a test in `test/*.property.test.ts` with the plain English name below.

1. **Unknown is never fits.** For any set of checks that contains an unknown and no does_not_fit, the verdict is unknown.
2. **One failure is enough.** For any set of checks that contains a does_not_fit, the verdict is does_not_fit.
3. **Order does not matter.** Shuffling the checks never changes the verdict.
4. **Voltage containment.** For any device range and part range, the voltage check fits if and only if the part range contains the device range.
5. **Wrong voltage is always caught.** For any UK 220 to 240 V variant and any part rated only within 100 to 130 V, the verdict is does_not_fit. This is the counterexample shown on camera: a 120 V motor for a 230 V grill.
6. **Normalisation.** Part numbers that differ only in case, spaces or hyphens match. Any other difference does not.
7. **No evidence, no pass.** Removing all citations from a fits check makes it unknown.
8. **Elimination.** For any plate evidence, the inferred variant is never one the evidence rules out, and two or more survivors always give unknown.

## Seed examples (real data)

- Pioneer PL-225 type WB: AC 220 to 240 V, United Kingdom (ARP1722, page 2).
- Belt PEB1060: parts list item 6 (ARP1552).
- The real plate prints 220-240V~ and BEAB Approved, with no type letters. The engine infers WB in two steps.
- Belt A claims PL-225 only: fits on identity.
- Belt B claims PEB1060 only: fits on identity.
- Belt C is a generic 195 mm belt with no claims: does not fit.
- Sony PS-LX45P is "Supplied from the HST-D3 or HST-D4", so a standalone revival does not fit.

## Out of scope

The registry files and schema, the MCP server, the web app and the repair specs. They import this package.
