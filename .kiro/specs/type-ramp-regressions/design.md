# Design: type ramp regressions

## R1. Numerals
`.numeral-md` was moved to the Display size (32px at 390), which is 1.33 times the 24px chapter heading. Under 40rem it now takes the Numeral step: 56px at 390, which is about 2.3 times the 24px heading. No documented step lands closer to 1.6 to 2 times, so the Numeral step is used as written. Above 40rem `.numeral-md` stays on the Display size. `DESIGN.md` says so in the Numeral line.

## R2. Home headline
The `.lead-head h1` override at 30rem and below is removed. The h1 inherits the Display step (32px at 390). `DESIGN.md` no longer says the home headline drops to the Headline size on a phone.

## R3. Filled check result
`VerdictPanel` gains a `folded` prop, off by default so the home live check does not change. When on, it shows the deciding check and any check that is not skipped, folds the rest into `skippedLine`, and strips the seller sentence from each summary with `withoutSellerNote`. The panel's own seller line is then the only one. `FitForm` turns it on. The deciding check is chosen by one shared function, `decidingCheck`, also used by `CandidateCallout` on `/repairs`.
