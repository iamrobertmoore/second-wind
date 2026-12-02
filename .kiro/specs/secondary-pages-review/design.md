# Design: secondary pages review

## Files

```
apps/web/
  lib/data.ts                     plate photo entry (R1)
  lib/owner-text.ts               observationLabel, observationText, withoutSellerNote, skippedLine, stepCountLine
  lib/rich-text.ts                richParts: backtick code and [text](url) links to segments (R6)
  lib/judge-path.ts               step 1 links the repository; names are in backticks
  components/Photo.tsx            real photo keeps its own shape
  components/Rich.tsx             renders richParts
  components/Evidence.tsx         CandidateCallout (R2); VerdictPanel can hide its verdict line (R7)
  components/ResultBox.tsx        the 1:1 call-out result and its empty state (R7)
  components/Marks.tsx            QuestionSign
  components/FitForm.tsx          three numbered groups (R7)
  components/StepPanels.tsx       optional intro replaces the run source line (R3)
  app/repairs/[case]/page.tsx     chapters 1 to 6 (R1 to R5)
  app/kiro/page.tsx, app/page.tsx render guide text with Rich (R6)
  app/check/page.tsx              page intro unchanged
  app/globals.css                 table labels in sentence case, .cand, .skipped, .fit-group, .rbox
  test/*.test.ts, e2e/*.e2e.ts    updated and new
```

## R1

`CASE_PHOTOS` gets `src: "/photos/pl-225-rating-plate.jpg"`, `placeholder: false` and an alt text in owner words. `Photo` takes the size of the image from the entry (`width` and `height`, 1280 and 340 for the plate), so the photo is not stretched. The hero entry stays a placeholder.

## R2

`CandidateCallout` takes a `CandidateView`. It picks the identity check, falls back to the verdict's first check with a citation if none exists, and draws one `.callout` holding the verdict badge, the identity summary without the seller note, and the citation. `skippedLine(checks)` counts checks with result `skipped` other than identity and names each by what the manual does not give: voltage is "rating", connector "connector", dimension "size", supply_source "power source". Any other check that is not skipped is drawn with the existing `CheckList`. The article around it is plain text and has no box, so there is one box per belt.

## R3 and R4

The old chapter 5 is deleted. The steps chapter opens with a call-out: the unplug line and `CitationLine` for the fitting steps' manual page. `StepPanels` takes an `intro` node. When it is given, the "manual's own steps" line is not drawn, so the page is cited once. `stepCountLine(n)` gives "There are 12 steps, one drawing each. They cover the whole repair, from unplugging to the speed check." The number is `groupSteps(...).groups.length`, the cards on screen.

## R5

`observationLabel(key)` maps keys to sentence-case labels, falling back to the key with spaces and a capital. `observationText(key, text)` drops photo and video file references, turns "UNKNOWN;" into "Not known.", turns "runs:" into "Runs.", and rewrites the strobe-disc aside as a plain sentence. The table CSS stops capitalising every word. The motor row carries `data-motor` and a bold "Running" or "Not yet tested".

## R6

`richParts(text)` returns `{ kind: "text" | "code" | "link" }` segments. `Rich` draws code in `<code>` and links in `<a>`. Guide text is a string with the markup, so the home page and `/kiro` share one source.

## R7

`FitForm` is one form with three `.fit-group` sections, each headed like a chapter (medium numeral beside an `h2`). Group 3 holds the button and the `#result` region. `ResultBox` draws the call-out: a dashed box with `QuestionSign` when empty, and a solid box with the belt glyph (only when the part is a belt), the verdict badge, the part and its manual page when there is a result. `VerdictPanel` gets `showVerdict={false}` so the verdict is not drawn twice. The checks stay as they were.
