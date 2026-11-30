---
name: check-fit
description: Check by explicit rules whether a replacement part fits an exact device variant, and explain every check with its manual citation. Use when an owner asks "will this part fit" for a belt or other part.
---

# Check whether a part fits

A part fits only when every applicable rule passes. The verdict is `fits`, `does_not_fit` or `unknown`. The rules engine decides. You explain.

## Steps

1. Have the variant first. If it is not known, use the `identify-variant` skill.
2. Call `list_parts` from the `second-wind` server to get the parts the manual lists, with part numbers.
3. List the candidates the owner is considering. For each, note only what the listing claims: the models it says it suits, the part numbers it names, and any rating, connector or measurement. Do not add claims the listing does not make.
4. Call `check_fit` once for each candidate. Set `candidate.part` to the manual part (for example `PEB1060` or `belt`). Pass the same plate evidence or `type_code` you used for the variant. Put the listing's claims in `candidate.models`, `candidate.part_numbers` and so on.
5. For each candidate, write:
   - the verdict, copied from the tool: `fits`, `does_not_fit` or `unknown`;
   - each check in one plain sentence: the rule, the result, the reason;
   - its citation: manual, page, and the short quote when there is one.
6. Say that a listing's claim is the seller's statement, not a measurement. A `fits` on identity means the claim matches the manual. It does not mean anyone measured the part.
7. Name the one candidate to buy: the one with `fits`. If several fit, say so and let the owner choose.

## Reading the answers

- `does_not_fit`: say which rule rejected it and on which manual page. Do not suggest it.
- `unknown`: say that evidence is missing, what is missing, and how to get it (usually: photograph the rating plate, then check again). It is not a fit.
- `skipped`: the manual gives that rule nothing to work on, for example a belt has no voltage rating. Show it. It is not `unknown` and it is not `fits`.
- `requiresTechnician` is true, or the part is marked safety-critical (the warning triangle, for example the AC power cord PDG1012): the exact listed part only, replaced only by a qualified technician. Write "This repair needs a qualified technician." and stop.

## Never

- Never recommend a part whose verdict is not `fits`.
- Never change a verdict, or decide fit yourself.
- Never invent a dimension. If the manual gives none, say the dimensions are unknown and to buy by part number.
