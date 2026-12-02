# Design: repair Pioneer PL-225 belt

## Evidence chain

```
plate photo
  -> printed supply range and approval mark
  -> manual variant table -> type WB, inferred from the plate
  -> manual parts list -> PEB1060 (Belt)
  -> candidate claims -> rule checks -> verdict
  -> fits
```

## Checks

| Candidate | Rule | Result | Why | Evidence |
| --- | --- | --- | --- | --- |
| belt-A | voltage | skipped | mechanical part: no electrical rating |  |
| belt-A | identity | fits | The listing claims model PL-225, the exact model, but no part number. A part-number match would be stronger. A listing's claim is the seller's statement, not a measurement. | ARP1552, page 6, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=6, "6 PEB1060 Belt" |
| belt-A | connector | skipped | The manual gives no connector for this part. |  |
| belt-A | dimension | skipped | The manual gives no dimensions for this part. |  |
| belt-A | supply_source | skipped | The manual does not say the device is powered from another unit. |  |
| belt-B | voltage | skipped | mechanical part: no electrical rating |  |
| belt-B | identity | fits | The listing claims part number PEB1060, which the manual lists as PEB1060. A listing's claim is the seller's statement, not a measurement. | ARP1552, page 6, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=6, "6 PEB1060 Belt" |
| belt-B | connector | skipped | The manual gives no connector for this part. |  |
| belt-B | dimension | skipped | The manual gives no dimensions for this part. |  |
| belt-B | supply_source | skipped | The manual does not say the device is powered from another unit. |  |
| belt-C | voltage | skipped | mechanical part: no electrical rating |  |
| belt-C | identity | does_not_fit | The listing claims neither part number PEB1060 nor model PL-225. A listing's claim is the seller's statement, not a measurement. | ARP1552, page 6, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=6, "6 PEB1060 Belt" |
| belt-C | connector | skipped | The manual gives no connector for this part. |  |
| belt-C | dimension | skipped | The manual gives no dimensions for this part. |  |
| belt-C | supply_source | skipped | The manual does not say the device is powered from another unit. |  |

## Verdict record

`verdict.json` is the `check_fit` verdict for the chosen part, copied unchanged, with the input it was given. Before `tasks.md` is written, the gate runs the rules again on that input and blocks the write unless they still say fits.
