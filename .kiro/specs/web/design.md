# Design: web

## Layout

```
apps/web/
  app/layout.tsx            shell, skip link, nav
  app/page.tsx              home
  app/repairs/[case]/page.tsx   evidence card (static, generateStaticParams)
  app/check/page.tsx        "Check a part" (server page, client form)
  app/kiro/page.tsx         "Use it in Kiro"
  app/globals.css           the only stylesheet
  components/               Photo, VerdictBadge, CheckList, Citation, FitForm
  lib/data.ts               explicit imports of registry JSON, device and case lookup
  lib/adapter.ts            registry Device -> rules Device, case plate -> PlateEvidence
  lib/case-view.ts          builds the evidence card data: variant, candidates, verdicts
  lib/spec-steps.ts         parses a repair spec's tasks.md (Node, build time)
  lib/figures.ts            e-waste and saving figures with citations
  lib/judge-path.ts         the steps for /kiro
  public/placeholders/      labelled placeholder SVGs, swapped for photos later
  test/*.test.ts            vitest
  e2e/*.e2e.ts              Playwright
docs/sources.md             the cited figures
```

## Choices

- Next.js App Router, static export of every page. React and Next are the only runtime dependencies. `@playwright/test` is the only new dev dependency. No component library, no CSS framework.
- Imports: `@second-wind/rules` for `decide` and `resolveVariant`, `@second-wind/registry` (the browser-safe entry) for `rulesView` and types. Never `@second-wind/registry/load`. The packages are consumed from `dist`, so `npm run build` for them runs before the web build, typecheck and tests (CI and the web `pre*` scripts do this).
- Registry data is imported as JSON through the package's `./devices/*` and `./cases/*` exports, then validated with `validateDevice` and `validateCase` at module load. A drift test fails if a file in those folders is missing from `lib/data.ts`.
- Adapter: the rules engine and the registry use different shapes. `lib/adapter.ts` maps `rulesView(device)` to the engine's `Device`: `type` to `typeCode`, `vMin`/`vMax` or `ranges` to `supplyVolts` and `supplyRanges`, destination to `markets`, `page` to a string, and `supplySource.units` to `suppliedFrom`. UNVERIFIED facts are already removed by `rulesView`. The adapter adds nothing the registry does not state. It sets no connector or dimension, because the registry holds none, so those checks show as skipped.
- Variant: the case plate becomes `PlateEvidence` (printed supply range parsed from `220-240V~`, approval mark BEAB tied to the United Kingdom) and `resolveVariant` runs on it. The result is compared with the case file's `variant_inference`. The card shows the engine's result and the case file's steps; a test fails if they disagree.
- Approval mark market: the case file stores the mark as text. A small table in `lib/adapter.ts` maps `BEAB` to `United Kingdom`. It is a documented assumption, shown on the card as outside the manual, as the case file says.
- Evidence card target part: `lib/data.ts` maps each case to the manual part number it repairs (PL-225 unit 1: PEB1060). A test checks the number exists in the device file.
- Candidate verdicts: `decide` runs on each candidate with only what the listing claims. The belt listings give no voltage, so the engine's voltage check is `unknown` and the verdict is `unknown` unless another rule rejects. The card shows that, with the missing evidence, and does not fill in a voltage.
- Repair steps: `lib/spec-steps.ts` finds `.kiro/specs/repair-<make>-<model>-*/tasks.md` for the case's device, and reads lines `- [x]` and `- [ ]` as steps. It runs in server components at build time using `node:fs`, with the repository root found from the app directory. On Vercel the project must include files outside its root directory. No spec means "No repair spec yet".
- Outcome: shown from the case file's `outcome` field if one is added later. Today there is none, so the card shows "Outcome pending". The site never states a result the data does not hold.
- Hero: an `<Photo>` component takes `src`, `alt` and an optional `placeholder` flag. A placeholder renders an SVG with a visible "Placeholder photo" label. Swapping is one path change in `lib/data.ts`. The "Working again today" line is shown only when the case has an outcome of success. Until then the page shows "Repair in progress".
- Check form: a client component. State is local. `decide` runs on submit and on change. Numbers are parsed strictly: blank means not stated, which the rules treat as unknown. The form has no network calls.
- Results are in a region with `aria-live="polite"`. The verdict is text plus a label, never colour alone.
- Figures: `lib/figures.ts` holds the values. `test/figures.test.ts` reads `docs/sources.md` and checks every figure string and URL appears there.
- Judge path: `lib/judge-path.ts` holds the steps. `power/README.md` does not exist yet. The steps follow the product steering until it does.
- No analytics, fonts from third parties or external scripts. A strict `Content-Security-Policy` header is not set, because static hosting config is a deploy decision.
- Playwright: `playwright.config.ts` builds and serves the site with `next start` on a fixed port. The test opens `/check`, picks Pioneer PL-225 type WB, part PEB1060, claims no part number or model, and expects the verdict "does not fit" and the identity check shown with its manual page. The browser comes from `npx playwright install chromium`. The test is not named `*.test.ts`, so the root vitest run skips it.

## Error handling

- A case or device file that fails validation stops the build with the file name.
- A missing spec or photo shows a plain message, not a broken page.
