# Design: secondary pages polish

## Files

```
apps/web/
  lib/data.ts                      plate entry gets a `narrow` source (R1)
  components/Photo.tsx             picture element with a narrow source (R1)
  components/ResultBox.tsx         empty state draws VerdictMark "unknown" at 56px (R2)
  app/globals.css                  R3, R4, R5, R6
  DESIGN.md                        caption step, and prose that named sizes now removed (R6)
  .impeccable/design.json          caption entry in typographyMeta, button css snapped (R6)
  test/secondary-pages.test.ts     narrow photo entry
  test/visual-world.test.ts        every font-size is on the documented ramp
  e2e/evidence-card.e2e.ts         picture at 390 and 1440, observations stacked, note icon inline
  e2e/check-part.e2e.ts            UNKNOWN mark, labels above controls, filled screenshots
```

## R1

`PhotoSource` gets an optional `narrow: { src, width, height }`. `Photo` renders `<picture>` with `<source media="(max-width: 39.99rem)" srcSet=narrow.src>` and the existing `img` for the wide file. The alt text lives on the `img` only, so both files share it. The CSS keeps `max-width: 100%; height: auto`, so the image shrinks and never grows past its file.

## R2

`ResultBox` draws `VerdictMark result="unknown" size={56}` in the empty box. The mark is the one in `Marks.tsx`, so its fill and symbol cannot drift from the verdict law. The box keeps its dashed outline and the line "No check yet". The Playwright test selects Pioneer, PL-225 and type WB (the type the plate gives once the manual's table is applied), types PL-225 as the claimed model, checks, and takes `fullPage` screenshots at 1440 by 900 and 390 by 844. WB is the only type the plate can infer, so the form's "I am not sure" path is not used.

## R3

`form.fit select, input, textarea` become `display: block` with the 0.35rem spacing (`xs`) above them. Labels stay weight 800. The Type label already stacks because its hint is a block, and now every other label does the same without a hint.

## R4

Under 40rem, `table[data-observed]` rows, headers and cells become blocks. The header loses its 30% width and bottom rule, the cell keeps the 2px rule, so each observation is a label over a value with a rule below.

## R5

The note's body is a `div` inside a flex row, so the first `p` kept its top margin and fell below the icon. The first child of that `div` loses its top margin and the last its bottom margin, as `.callout` already does.

## R6

DESIGN.md frontmatter has numeral, display, headline, title, body and label. Adding `caption` (0.875rem, 400, 1.3) gives small text one step. Mapping, by nearest documented size:

| Was | Becomes |
| --- | --- |
| 0.875rem (small text, pins, cites, key numbers) | caption |
| 0.95rem, 0.975rem | label size, 0.9375rem |
| 1rem (inventory heading) | label, 0.9375rem |
| 1rem (part name, phone explainer) | body, 1.0625rem |
| 1.125rem, phone wordmark | body, 1.0625rem |
| 1.1875rem (explainer, buttons), 1.375rem (wordmark) | title, 1.25rem |
| 1.75rem (phone headline, figure number) | headline clamp |
| 2.25rem, 2.5rem (small numerals) | 2.125rem, the top of the headline step |
| 4rem (phone lead numeral) | 3.5rem, the numeral step's lowest size |
| clamp(2.75rem, 6vw, 4rem) (medium numeral) | the display clamp |

The DESIGN.md prose that named the old sizes is edited to match. The unit test reads the frontmatter, collects every rem value in a `fontSize`, and fails on any `font-size` in the stylesheet outside that set (em values for code are ignored).
