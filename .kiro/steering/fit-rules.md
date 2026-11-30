---
inclusion: fileMatch
fileMatchPattern: ["packages/rules/**", "packages/registry/**", "packages/mcp/**", ".kiro/specs/repair-*/**"]
---
# Fit rules

A part fits a device only when every applicable rule passes. The verdict has three values: `fits`, `does_not_fit`, `unknown`.

## Combining checks (fixed; do not change without a spec)
1. If any check is `does_not_fit`, the verdict is `does_not_fit`.
2. Otherwise, if any check is `unknown`, the verdict is `unknown`.
3. Only if every applicable check is `fits` is the verdict `fits`.
A check that does not apply (the manual gives no data for it) is `skipped`, shown to the user, and ignored in the combination. Skipped is not unknown, and unknown is not fits.

## Rules
- **voltage**: applies to electrical parts only. The part's rated range must contain the device's supply range for its exact variant (from the plate and the manual's variant table). Different range: `does_not_fit`. Either range missing: `unknown`. A mechanical part (a belt, for example) has no electrical rating: the check is `skipped` with the reason "mechanical part: no electrical rating". The manual's parts list decides the kind. A listing's own label counts only when the manual lists no part, so it can never remove the check from an electrical part.
- **identity**: the part claims the part number the manual lists (compare after normalising case, spaces and hyphens) OR claims the device's exact model, or a model the manual itself names as sharing the part (the PL-225 manual refers to the PL-223 manual ARP1552). It claims either: `fits`, and the card says which claim matched. It claims neither: `does_not_fit`. A listing's claim is the seller's statement, not a measurement: the evidence card says so.
- **connector**: connector type and pin count are equal, when the manual gives them.
- **dimension**: within the stated tolerance, only when the manual gives the dimension. Never invent a dimension.
- **supply_source**: if the manual says the device is powered from another unit ("Supplied from the HST-D3 or HST-D4"), it cannot be revived on its own. Report `does_not_fit` for a standalone revival, with the citation.

## Evidence
Every check carries at least one citation: manual reference (for example ARP1722), page, URL, and a short quote when the page has selectable text. A check without evidence is `unknown`.

## The variant
The variant comes from the plate photo. Until a plate has been read, the variant is `unknown`, every voltage check is `unknown`, and no part may be recommended for ordering.
- If the plate prints the type code, the variant is `confirmed`.
- If it does not (the Pioneer PL-225 plate prints no type letters), infer by elimination: start from every type in the manual's variant table and remove each type the plate's evidence rules out (the printed supply range; an approval mark tied to one market, such as BEAB for the United Kingdom). Exactly one type left: the variant is `inferred`, and every elimination step is shown with its evidence. More than one left: `unknown`.
- `inferred` counts as known for the rules, but the card always labels it "inferred from the plate", never "printed".
