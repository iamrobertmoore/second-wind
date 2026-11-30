# Requirements: web

A static Next.js site for owners. It shows each repair as an evidence card and lets anyone check a part against the same rules engine, running in their browser.

## User story

As the owner of an unsupported device, I want to see the evidence behind a repair and test a part myself, so that I can trust the verdict without trusting a model.

## Requirements

### R1. Home
1. The home page has one sentence saying what Second Wind does.
2. It shows the hero revival: a photo of the working turntable and the line "Unsupported since [year]. Working again today."
3. Until the repair is finished, the hero shows a labelled placeholder photo, and the line is not shown as fact. The page says the repair is in progress.
4. It links to every repair evidence card, one link per case file.
5. It links to the "Check a part" page and the "Use it in Kiro" page.

### R2. Evidence card
1. There is one card per case file in `packages/registry/cases/`, at `/repairs/<case>`.
2. The card shows the plate photo (a labelled placeholder until a photo exists) and what the plate prints.
3. It shows the exact variant. The label says "printed on the plate" only when the plate printed the type code. Otherwise it says "inferred from the plate" and lists every elimination step with its evidence.
4. It shows the manual's variant-table citation for the variant: manual, page, link and quote.
5. It lists each candidate part with its verdict, from the rules engine, and for each check the rule, the result and the citations. A rejected part names the rule that rejected it and the manual page.
6. It says that a listing's claim is the seller's statement, not a measurement.
7. It shows the repair steps from the repair spec's `tasks.md`, each ticked or not. If no repair spec exists, it says so.
8. It shows the outcome. With no outcome in the data, it says "Outcome pending".
9. The card reads the case file and the registry at build time. Changing the case file changes the card with no code change.
10. A safety-critical part is never offered for ordering. The card says "This repair needs a qualified technician."
11. A part is recommended for ordering only when its verdict is `fits`.

### R3. Check a part
1. The form lets the owner pick make, model and type from the registry. Type options come from the variant table of the chosen model.
2. The owner picks which listed part to check, then describes the candidate: the part numbers and models it claims, its rated voltage range, its connector type and pins, and its dimensions.
3. The verdict comes from `decide` in `packages/rules`, run in the browser. The site has no server route that decides fit.
4. The result shows the verdict, then every check with its result, summary and citations. Skipped checks are shown as skipped.
5. `unknown` is shown as unknown, never as fits. Each unknown check says what evidence is missing.
6. When the chosen model has no variants in the registry, or no listed parts, the form says what is missing in plain words.
7. When the part is safety-critical, the result says "This repair needs a qualified technician."
8. A "device powered from another unit" model shows the supply-source rejection with its citation.

### R4. Use it in Kiro
1. A page at `/kiro` gives the judge path, step by step, from the power README.
2. Each step says what to type or open, in plain words.
3. If the power README does not exist yet, the page uses the product steering as its source, and the task report says so.

### R5. Sourced figures
1. The site shows one e-waste figure and the money saved against buying new, each with its source.
2. The figures are exactly those in `docs/sources.md`. A test fails if the site's figures and that file differ.
3. Each figure has a citation: name, publisher, link and the date read where one is given.

### R6. Privacy and keys
1. No API keys. No server-side model calls. No analytics or tracking scripts, no cookies set by the site.
2. Nothing the owner types in the form is sent anywhere.

### R7. Accessibility
1. Every interactive element works with the keyboard, with a visible focus outline.
2. Text meets WCAG AA contrast (4.5 to 1).
3. Every photo has alt text. A placeholder says it is a placeholder.
4. Form fields have labels. Results are announced to screen readers.
5. The layout works from 320 px wide.

### R8. Tests and build
1. Unit tests (vitest) cover the data loading, the case view, the spec parser and the figures check.
2. One Playwright test runs the production build in a browser: a generic belt is rejected, and the page shows the identity rule.
3. `npm run build` for `apps/web` produces a static Next.js build.

### R9. House rules
1. No em dashes. British English. Short sentences. UI copy speaks to the owner.
2. No logos in images. No rival products or other entries named.
3. Public files never say where a device was bought.
4. No component library. The design pass comes later: plain defaults, with styles in one CSS file.
