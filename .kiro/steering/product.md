---
inclusion: always
---
# Product: Second Wind

Second Wind brings abandoned electronics back to life. The owner photographs the rating plate; Second Wind identifies the exact hardware variant, finds the original service manual, checks by explicit rules whether a replacement part fits, and writes the repair as a Kiro spec a non-expert can follow.

## Who it is for
People who own a good device its maker no longer supports: a 1980s turntable, an old grill, a power tool. The question that stops most repairs is "will this part fit my exact unit?" Second Wind answers it with evidence.

## What it is not
Not a general "AI repair assistant" and not fault diagnosis from a camera. It does three narrow things and shows the evidence for each one:
1. The exact variant, read from the plate and confirmed against the manual's variant table.
2. A part accepted by rules, or rejected with the rule and the manual page that rejected it.
3. The repair written as a spec, ending with the device working.

## Principles
- The model proposes; the rules decide. A verdict of "unknown" is never treated as "fits".
- Every claim shows its evidence: manual, page, and a short quote where the page has text.
- Safety before progress: nothing mains powered is opened while plugged in, and no part whose rating does not match the plate is ever recommended.
- Plain English for owners, not technicians. Short sentences. No jargon without a one-line explanation.

## The hero case
A 1980s Pioneer PL-225 belt-drive turntable, bought "spares or repairs" because the belt has perished. The plate says type WB (United Kingdom, AC 220 to 240 V). The service manual's parts list names the belt as PEB1060. A generic belt with no model or part claim is rejected by rule; the PL-225 belt is accepted; the platter turns again and a record plays.
