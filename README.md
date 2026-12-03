![A dead Pioneer PL-225 turntable beside the same deck turning again after a new belt, then Second Wind rejecting a generic belt with the manual page that rules it out](docs/demo.gif)

# Second Wind

**Will this belt fit my old turntable? Second Wind works out the deck's variant from its rating plate and the maker's manual, then checks a listing's claims by fixed rules, citing a manual page for each check it can run. Kiro writes the repair as a spec you follow.**

Built with Kiro for Kiroween 2026, category Resurrection: hardware its maker stopped supporting, brought back.

[Live site](https://second-wind-three.vercel.app) · [Check a part](https://second-wind-three.vercel.app/check) · [The PL-225 repair](https://second-wind-three.vercel.app/repairs/pioneer-pl-225-unit-1) · [Use it in Kiro](https://second-wind-three.vercel.app/kiro) · [Demo video](https://www.youtube.com/watch?v=b2W44W5wXn4)

I paid £27.99 for a 1980s Pioneer PL-225 turntable sold as "spares or repairs". The platter wouldn't turn, because the belt had perished. Belts for it are listed everywhere, the listings say they fit, and the manual gives no belt size to check them against.

What the manual does give is a part number, PEB1060, and a table of the deck's variants. So Second Wind only accepts a listing that traces back to the manual: one that names this exact model or carries the manual's part number. A generic belt that names neither is rejected, with the parts-list page that says why. When it can't know, it says unknown, and unknown is never a yes.

Two belts passed. Belt B carries the manual's part number, the stronger match; belt A only names this exact model, which is the seller's word. I fitted belt A using the eight steps on page 3 of the owner's manual. The platter turns again. The deck and the belt cost about £35 together, before postage, against £119 for a new entry-level deck.

## Try this, watch what happens

| Try this | What happens |
|---|---|
| On the [home page](https://second-wind-three.vercel.app/#live-title), check "Generic belt C" for the PL-225 | **INCORRECT.** It claims no model and no part number, so the identity rule rejects it, citing the parts list (ARP1552, page 6). |
| On [Check a part](https://second-wind-three.vercel.app/check), pick the PL-225, choose "Work it out from my plate", type `220-240` and tick BEAB. Pick the motor assembly and type a listing for PYY1047 rated 220 to 240 V. Then change the plate to `110-127, 220-240` and untick BEAB | The plate fields work the type out step by step: **WB**, and the motor **FITS**. Two printed ranges leave the export type **RD**, and the same motor is **INCORRECT**, because it can't run on 110 to 127 V. Choose "I am not sure" and the answer is **UNKNOWN**. |
| [Open the PL-225 repair](https://second-wind-three.vercel.app/repairs/pioneer-pl-225-unit-1) | The plate prints no type code, so the variant is worked out by elimination. It prints one supply range, which rules out the dual-voltage export type /RD. The BEAB mark rules out the European type /WEM. That leaves /WB. Then the manual's own belt-fitting steps, each with a drawing, ticked as I did them. |

## Why it matters

62 billion kg of electronic waste was generated in 2022, and only 22.3 per cent of it was documented as formally collected and recycled ([Global E-waste Monitor 2024](https://www.itu.int/en/ITU-D/Environment/Pages/Publications/The-Global-E-waste-Monitor-2024.aspx)).

## How it works

- **The variant comes from the plate.** If the plate prints the type code, it's confirmed. If it doesn't, every type in the manual's variant table is a candidate and each piece of plate evidence removes some. One left: "inferred", with every step shown. More than one: unknown.
- **Fixed rules decide fit.** Reading a plate photo is a job for a model; deciding fit is done in code. Five rules in plain TypeScript (voltage, identity, connector, dimension, supply source) each return fits, does not fit, unknown or skipped, with citations. If any check fails, the part doesn't fit; if none fails but one is unknown, the verdict is unknown. A check the manual has no data for is skipped and shown as skipped. A listing's claim is the seller's statement, not a measurement, and the site says so next to every verdict.
- **Safety.** Every repair starts unplugged. No mains-side work, ever. A part the manual marks as safety-critical is only replaced by a technician with the exact part.
- **The repair is a Kiro spec,** in `.kiro/specs/repair-pioneer-pl-225-belt/`. A hook refuses to write the tasks unless the part passes. `check_fit` signs its result with a key kept outside the repository, and the gate checks that signature and runs the rules again, so a record edited after signing is blocked, even when the input and the verdict are changed together. [Here it is blocking Kiro, three times](docs/repair-gate-demo.md).

## Use it in Kiro

```bash
git clone https://github.com/iamrobertmoore/second-wind && cd second-wind && npm ci && npm run build
kiro-cli powers install ./power
kiro-cli chat --v3 --trust-workspace --agent turntable-tech
```

Then give it `examples/plates/pioneer-pl-225-plate.jpg` and ask whether a belt fits. It answers through the `second-wind` MCP server (`lookup_variant`, `list_parts`, `check_fit`, `cite_manual`) and writes the repair spec.

## How I built it with Kiro

Kiro wrote every package from a spec, under steering files for the fit rules, the safety rules and the house style. I wrote the specs' prompts, reviewed every result, and kept a log of each time I overruled it. The fixes from the two review rounds were made outside Kiro and are in the [CHANGELOG](CHANGELOG.md); the feature after them, signed verdicts, went back through Kiro as a spec. The full account is in [KIRO.md](KIRO.md).

## Scope, honestly

- One repair is complete, on my own deck. Three turntables are in the registry; the other two have no repair case yet.
- The site has no photo upload. Kiro reads the plate photo; on the site you type what the plate prints, and what the listing claims.
- The manual gives no belt size, so no belt was accepted or rejected on size.

## Repository

| Path | What it is |
|---|---|
| `packages/rules` | The rules engine. Pure functions, no I/O, runs in Node and the browser. |
| `packages/registry` | Device data: variants, parts, procedures, every fact with a manual citation. |
| `packages/mcp` | The `second-wind` MCP server Kiro calls. |
| `apps/web` | The site, Next.js on Vercel, no API keys. |
| `power/` | The Kiro power: MCP entry and four skills. |
| `.kiro/` | Steering, hooks, agents and 18 specs: 11 for the product and the repair, 7 for design review rounds. |

```bash
npm ci && npm run build && npm test
```

336 tests, including property-based tests of the rules (fast-check). [Here's what happened when I broke the voltage rule on purpose](docs/property-test-demo.md). MIT licence.
