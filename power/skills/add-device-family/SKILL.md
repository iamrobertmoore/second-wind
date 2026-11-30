---
name: add-device-family
description: Add a new device to the Second Wind registry from its service manual, with a citation for every fact, and add a custom agent for its family. Use when a device is not in the registry.
---

# Add a device family

Use this when `lookup_variant` says the device is not in the registry. Every fact needs a citation. A fact you cannot cite is marked UNVERIFIED, and the rules ignore it.

## Steps

1. Ask the owner for the make, the model and where the service manual is. If there is no manual, stop and say the registry cannot hold the device without one.
2. Open the manual page by page, for the pages you need only. Never download a manual in bulk or scrape a site. Respect `robots.txt`. If a bot check appears, stop and ask the owner to open the page.
3. Read three things from the manual:
   - the variant table: each type code, its supply range, its market;
   - the parts list: part numbers, descriptions, which are marked safety-critical (warning triangle), and whether each is electrical or mechanical;
   - whether the device is powered from another unit.
4. Write `packages/registry/devices/<make>-<model>.json`, lower case with hyphens, following `packages/registry/schema/device.schema.json` and the existing `pioneer-pl-225.json`. For every fact give `citation` with `manual`, `page`, `url` and a short `quote` where the page has text. Quotes stay short.
5. For a fact you cannot cite, set `"status": "UNVERIFIED"` on it and say why. Never fill a gap from memory. Never invent a dimension.
6. Add a custom agent for the family in `.kiro/agents/<family>-tech.json`, based on `turntable-tech.json` or `grill-tech.json`. Copy the structure and change the name, description and the family wording. Do not change those two files. If Kiro refuses the write, put the file in `kiro-staging/agents/` and tell the owner a human must move it unchanged.
7. Run `npx vitest run packages/registry`. Report the count as "N/N tests". If a file fails the schema, fix the file, not the schema.
8. Tell the owner what was added, which facts are UNVERIFIED, and what to photograph or read next to remove each one.

## Never

- Never add a fact without a citation, unless it is marked UNVERIFIED.
- Never mention where a device was bought in a public file.
- Never name rival products.
- Never change the rules engine to make a new device pass.
