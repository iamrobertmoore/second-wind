# Requirements: repair Pioneer PL-225 belt

The Pioneer PL-225 has this problem: Platter does not rotate. This spec repairs it with a part that passed the fit rules.

## Safety

1. Unplug the device from the mains, and keep it unplugged until the reassembly step says otherwise.
2. Do not open a sealed power supply, work on mains wiring, replace a mains cord or plug, or solder on the mains side. If the repair needs any of these: This repair needs a qualified technician.
3. Fit only a part whose verdict is `fits`. A verdict of `unknown` is not a fit.
4. A part the manual marks as safety-critical (the warning triangle) is replaced only with the exact listed part, and only by a qualified technician.
5. Run the device only on a supply its plate lists.

## The variant

- Plate photo: `working/footage/IMG_5534.JPG`.
- Plate prints, model: PL-225.
- Plate prints, description: STEREO TURNTABLE.
- Plate prints, supply: 220-240V~.
- Plate prints, frequency: 50, 60Hz.
- Plate prints, power: 2W.
- Plate prints, insulation: double-insulated (Class II square-in-square symbol).
- Plate prints, approval_mark: BEAB Approved.
- Plate prints, origin: MADE IN JAPAN.
- Plate prints, serial: JD 13087 (last character partly obscured).
- Plate prints, other: PAL 1140-A.
- Variant: type WB, inferred from the plate.
- Manual variant table: ARP1722, page 2, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=2, "WB ... AC220V-240V ... United kingdom".
- The plate prints no type letters, so the variant is worked out by elimination:
  1. The plate prints one supply range, 220 to 240 V. A dual-voltage type's plate prints both of its ranges. Removed: RD. Left: WEM, WB. Source: ARP1722, page 2, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=2, "RD ... 110V-127V, 220V-240V ... General export".
  2. The plate carries the BEAB mark, which belongs to United Kingdom. Removed: WEM. Left: WB. Source: ARP1722, page 2, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=2, "WEM ... AC220V-240V ... European continent".
- One step rests on an approval mark. The mark is evidence from the plate, outside the manual.

## Candidate parts

### R1. belt-A: Accepted

- Verdict: `fits` (the part this repair uses).
- The listing claims: models: PL-225. This is the seller's statement, not a measurement.
- Rule `voltage`: `skipped`. mechanical part: no electrical rating
- Rule `identity`: `fits`. The listing claims model PL-225, the exact model, but no part number. A part-number match would be stronger. A listing's claim is the seller's statement, not a measurement.
  - Evidence: ARP1552, page 6, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=6, "6 PEB1060 Belt".
- Rule `connector`: `skipped`. The manual gives no connector for this part.
- Rule `dimension`: `skipped`. The manual gives no dimensions for this part.
- Rule `supply_source`: `skipped`. The manual does not say the device is powered from another unit.

### R2. belt-B: Accepted

- Verdict: `fits`.
- The listing claims: models: PL-Z81, PL-Z82, PL-Z83, PL-Z91, PL-Z92, PL-Z93, PL-Z94; part numbers: PEB1060. This is the seller's statement, not a measurement.
- Rule `voltage`: `skipped`. mechanical part: no electrical rating
- Rule `identity`: `fits`. The listing claims part number PEB1060, which the manual lists as PEB1060. A listing's claim is the seller's statement, not a measurement.
  - Evidence: ARP1552, page 6, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=6, "6 PEB1060 Belt".
- Rule `connector`: `skipped`. The manual gives no connector for this part.
- Rule `dimension`: `skipped`. The manual gives no dimensions for this part.
- Rule `supply_source`: `skipped`. The manual does not say the device is powered from another unit.

### R3. belt-C: Rejected

- Verdict: `does_not_fit`.
- The listing claims: no model and no part number. This is the seller's statement, not a measurement.
- Rule `voltage`: `skipped`. mechanical part: no electrical rating
- Rule `identity`: `does_not_fit`. The listing claims neither part number PEB1060 nor model PL-225. A listing's claim is the seller's statement, not a measurement.
  - Evidence: ARP1552, page 6, https://www.manualslib.com/manual/3964171/Pioneer-Pl-225.html?page=6, "6 PEB1060 Belt".
- Rule `connector`: `skipped`. The manual gives no connector for this part.
- Rule `dimension`: `skipped`. The manual gives no dimensions for this part.
- Rule `supply_source`: `skipped`. The manual does not say the device is powered from another unit.

## Outcome

The original symptom no longer occurs. Belt A fitted on 2 December 2026 with the manual's eight steps. The platter turns again.

Planned check: the platter turns when the tonearm is swung in.
