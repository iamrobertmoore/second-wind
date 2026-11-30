---
name: identify-variant
description: Read the rating plate on an old device and confirm its exact variant against the service manual's variant table. Use when an owner shares a plate photo or asks which version of a device they have.
---

# Identify the variant

The variant is the exact version of the device, such as type WB (United Kingdom). The plate decides it. The model proposes; the rules decide.

## Steps

1. Ask for a photo of the rating plate if there is none. The plate is usually on the back or underside. Stop until you have it.
2. Read the plate. Note only what it prints:
   - the type letters, if any;
   - the supply range, for example 220-240V~;
   - the frequency;
   - any approval mark, with the market it belongs to (BEAB means the United Kingdom).
   Do not guess a letter you cannot read. Say it is unreadable.
3. Call `lookup_variant` from the `second-wind` server.
   - The plate prints the type letters: pass `make`, `model` and `type_code`.
   - It does not: pass `make`, `model` and `plate` (`supply_volts` with `min` and `max`, `frequency_hz`, `approval_marks` each with `mark` and `market`).
4. Say the result in plain words:
   - `confirmed`: "The plate prints type WB. The manual's variant table lists it as United Kingdom, AC 220 to 240 V."
   - `inferred`: "Inferred from the plate, not printed." Show every elimination step, with its evidence and citation (manual, page, quote).
   - `unknown`: say which types are still possible, and stop.
5. If an inference rests on an approval mark, say that the mark is evidence outside the manual.
6. If the device is not in the registry, say so and stop. Do not supply facts from memory. The `add-device-family` skill adds a device.

## Never

- Never call an inferred variant "printed".
- Never carry on to a part check when the variant is `unknown`. Say what is missing: photograph the rating plate, with the supply range and any approval mark readable.
- Never suggest running the device on a supply its plate does not list.
