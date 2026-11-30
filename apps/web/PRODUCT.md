# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary:** the owner of a good device its maker no longer supports (a 1980s belt-drive turntable, an old grill, a power tool) who wants to know whether a cheap replacement part will fit their exact unit, and how to fit it safely. Usually not an electronics expert.
- **Second audience:** hackathon judges and Kiro users who check the evidence behind each answer and install the Kiro power to try it on their own device.

## Product Purpose
Second Wind brings abandoned electronics back to life. The owner photographs the rating plate; Second Wind identifies the exact hardware variant, finds the original service manual, checks by explicit rules whether a replacement part fits, and writes the repair as a Kiro spec a non-expert can follow. Success is a dead device working again, proven on camera.

## Positioning
- The exact variant, read from the plate and confirmed (or inferred by elimination, with every step shown) against the manual's variant table.
- A part proven to fit by deterministic rules, or rejected with the rule and the manual page that rejected it. The model proposes; the rules decide; "unknown" is never "fits".
- The repair written as a real Kiro spec with numbered, checkable steps.
- Never a generic "AI repair assistant" or camera-based fault diagnosis.

## Operating Context
- The website shows evidence cards for repaired devices and a "check a part" form that runs the same rules engine in the browser. Plate reading from a photo happens inside Kiro (the power), not on the site.
- No API keys, no server-side model calls, no tracking.
- The hero case: a Pioneer PL-225 bought "spares or repairs" because its belt had perished; plate infers type WB (UK, 220 to 240 V); the belt is accepted on its PL-225 claim; the fitting steps come from the owner's manual, page 3; the proof is a 50 Hz strobe disc standing still at 33 1/3 and 45 rpm.

## Capabilities and Constraints
- Stack: Next.js App Router, static, deployed on Vercel; rules engine and registry are shared TypeScript packages.
- Every fact on the site carries a citation (manual, page, URL). Unknowns are shown as unknown.
- Safety rules override everything: unplug first, no mains-side work, never recommend a part that does not fit.
- Undecided: the real photos of the device (placeholders until the repair is filmed, Wed 2 Dec 2026).

## Brand Commitments
- Name: Second Wind.
- No third-party logos or trademarks in imagery (manufacturer badges taped over or blurred); model names may appear as text in the evidence.
- No Halloween costume required.
- Plain British English, short sentences, speaking to the owner. No em dashes anywhere. Never say where a device or part was bought. Never name other hackathon entries.

## Evidence on Hand
- The real rating plate photo, before footage (platter not turning) and the motor test (owner's footage, 30 Nov 2026), outside the repo until edited.
- Cited manual pages (ManualsLib): ARP1722 page 2 (variant table), ARP1552 parts list (belt PEB1060), owner's manual pages 3, 5 and 7.
- One sourced e-waste figure (Global E-waste Monitor 2024) and the repair-versus-new cost in docs/sources.md.
- No testimonials, users or metrics exist; none may be invented.

## Product Principles
1. Evidence before verdict: every answer shows the manual page it rests on.
2. Unknown is honest: say what is missing and how to get it, usually "photograph the plate".
3. Safety first, always visible, never buried.
4. Written for owners, not technicians.
5. The device working again is the point; the software is the means.

## Accessibility & Inclusion
WCAG 2.2 AA: keyboard use, visible focus, AA contrast, alt text on every photo, readable at phone width.
