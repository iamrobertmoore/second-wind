# Design: visual world polish

## Files

```
apps/web/
  lib/step-groups.ts          twelve groups; every known move has a drawing
  lib/owner-text.ts           ownerText(): spec wording to owner wording, for display only
  lib/home-case.ts            adds ownerContext()
  components/DrawingFrame.tsx labels: overlay when wide, numbered pins and key when narrow
  components/StepDrawings.tsx plate, part, size and strobe drawings; label anchors moved clear of parts
  components/PlatterDrawing.tsx  labels moved inside the frame
  components/StepPanels.tsx   owner text, drawing for every group, content-height cards
  components/Inventory.tsx    one row structure
  app/globals.css             container query for labels, grid columns, inventory rhythm
  e2e/labels.e2e.ts           label layout at four widths
```

## Step groups

The twelve panels are: unplug, plate, part, size, lift, turn, rim, loop, lower, release, plug, strobe. The old final panel splits in two. "Put every cover back" and "plug in" stay in `plug`. "Try it" and "if anything is different" become `strobe`, which has its own drawing. `pureCheck` stays as a flag on the data (the plate, part and size steps ask the owner to check, not to do), but it no longer decides whether there is a drawing. Twelve divides by two and three, so the grid fills in both layouts. A repair with another count still fills its last row: the last card spans the free columns.

## New drawings

All use the shared 720 by 440 frame, ink 2px keylines, flat fills, no shadow.

- Plate: a rounded plate with blank rows. Model and supply range sit in the rows as labels. A BEAB box sits on the plate. To the right, three chips in a column, each a square mark and a type: RD with the red X, WEM with the red X, WB with the blue tick. A short line joins each X chip to the thing that ruled it out.
- Part: a paper call-out box with rounded corners holds the belt at 1:1 with a "1:1" tag. The FITS badge and the manual page link hang below the box. They exist only when `newPartView` is defined. Otherwise the box shows the yellow question mark and no page.
- Size: the belt in brick red, a dashed outline larger than the belt, dimension ticks, and the yellow UNKNOWN mark nested in the drawing.
- Strobe: the turntable in gray, the platter with ringed disc, a curved arrow for the turn.

## Labels

`DrawingFrame` renders each label twice, and CSS shows one.

- Wide: the label sits over the drawing (an HTML span, placed by percentage). It shows when the stage is at least 36rem wide, by a container query on `.dstage`.
- Narrow: a numbered pin (HTML, 14px or more, round) sits at the label's anchor. Under the drawing an ordered list names each number. The anchor of every label is at least 40 units from each edge of the 720 by 440 frame, so a pin never touches the frame.

A label may carry `to`, a point on the part it names: a leader (marked `data-leader`) runs from the anchor to it. A label may carry `short` wording for over the drawing while the key uses the longer wording. Text printed on a part (the model on the plate) is a `prints` entry: no box, no pin, not in the key. The plate face and the call-out box are marked `data-ground`, so a print may sit on them. The plate, part and size drawings are shorter than 440 units so no frame ends in empty space.

The label order in the array is the pin number. Anchors are placed in open space beside the part with a hand-drawn leader. The hidden layout is `display: none`, so it is out of the layout and out of the accessibility tree.

## Owner text

`ownerText(text, ctx)` runs on the step body and check before display. `ctx` holds the part word, the model and the candidate names. It rewrites:

| Spec wording | Website wording |
| --- | --- |
| `the variant in requirements.md: type WB, inferred from the plate` | `the variant worked out from your plate (type WB)` |
| `the accepted listing belt-A` | `the belt you ordered (listed as fitting the PL-225)` |
| `the listing you order is belt-A and it names model PL-225` | `the belt you order is listed as fitting the PL-225` |
| any other candidate id | the candidate's name, such as `Belt A` |
| any other `*.md` name | removed with its clause |

The spec files are not touched. The intro line no longer names the spec folder.

## Layout

- The `.booklet` grid has one column under 44rem, two to 64rem, three above. Cards align to the top of their cell, so a card is as tall as its content. A last card that would stand alone spans the free columns.
- Inventory rows are a grid of three rows: name, claim, then badge with citation. The claim never wraps in a row that has room, and every row has the same three lines.
- The phone's first section is shortened: the check's explainer line goes, and choice rows are tighter, until half the section is in the first viewport.

## Tests

- `test/step-groups.test.ts`: twelve groups, a drawing for every known move, even count.
- `test/owner-text.test.ts`: the table above, and no `.md` or internal id in the output for the real spec.
- `test/visual-world.test.ts`: brick red users unchanged, labels 14px or more, no em dash.
- `e2e/labels.e2e.ts`: at 390, 768, 1024 and 1440, no two labels overlap, none is clipped by its stage, none covers a painted part of its drawing.
- `e2e/home.e2e.ts`: drawings in all twelve panels, plate, belt and size content, grid rows, inventory rows, first-viewport share, owner language.
- `scripts/test/repair-spec.test.ts` is unchanged and must still pass.
