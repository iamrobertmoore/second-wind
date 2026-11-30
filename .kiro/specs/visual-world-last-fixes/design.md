# Design: visual world last fixes

## Files

```
apps/web/
  lib/home-case.ts               shortClaim(); LiveCandidate gains shortClaim
  components/LiveCheck.tsx       each option holds a long and a short claim
  components/DrawingFrame.tsx    callout prop; data-pin and data-leader carry the marker number
  components/StepDrawings.tsx    step 3 call-out, step 12 marker dropped, leaders added or moved
  app/globals.css                phone: short claims shown, tighter spacing; .dcallout
  test/home-case.test.ts         short claim wording
  test/drawing-markers.test.ts   every marker has a leader, rendered from the real drawings
  e2e/labels.e2e.ts              every marker's leader ends on a painted shape, or it sits on one
  e2e/home.e2e.ts                step 3 call-out selectors
```

## N1

Each option renders `<small>` with two spans. The long span ("Claims model PL-225") shows by default. Under 30rem the long span hides and the short span shows, on the same line as the name. `shortClaim` gives a part number when the listing has one ("Part PEB1060"), else the first model with a count of the rest ("Listed for PL-225"), else "No model or part number". The phone spacing is tightened in the existing 30rem block: gap between the three parts of the first section, check panel padding, choice rows, legend, inventory rows, key gap, explainer size, drawing padding.

## N2

`DrawingFrame` takes a `callout`: content that sits under the drawing in a paper keyline box, has no number and is always visible. Step 3 passes the FITS badge and the citation link (or the UNKNOWN badge and its line). The drawing is shorter, so no space is left empty under the box. The step 12 marker is removed. The text it carried is already in the step's own lines.

`data-pin` and `data-leader` carry the marker number, so a test can pair them. The Playwright test hides the leaders, pins and labels, then asks the browser which shapes lie under each leader's end dot (and a 3px ring round it). A marker with no leader must itself lie on a shape. The plate face and the call-out box (`data-ground`) do not count for a leader's end, since a leader should point at a part. The test waits for the home drawing's belt to land before it measures.

The unit test renders every drawing and checks that each pin has a leader with the same number, so a new unanchored marker fails without a browser.
