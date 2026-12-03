---
name: Second Wind
description: A numbered build-instruction booklet that shows, page by page, whether a part fits your exact model.
colors:
  sky: "#aee1ff"
  sky-light: "#d9f1ff"
  grid-rule: "#97d1f5"
  ink: "#111111"
  ink-2: "#2e4457"
  paper: "#ffffff"
  plate: "#d9d9d9"
  brick: "#e53935"
  yellow: "#ffcd00"
  accent: "#147bd1"
  accent-deep: "#0f62a8"
  accent-ink: "#0a4f96"
typography:
  numeral:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(3.5rem, 9vw, 6rem)"
    fontWeight: 900
    lineHeight: 0.82
    letterSpacing: "-0.04em"
    fontFeature: "tnum"
  display:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(2rem, 4.6vw, 3.5rem)"
    fontWeight: 850
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.125rem)"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 750
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 850
    lineHeight: 1
    letterSpacing: "0.04em"
  caption:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.3
rounded:
  tag: "4px"
  field: "6px"
  panel: "8px"
  pin: "50%"
spacing:
  xs: "0.35rem"
  sm: "0.6rem"
  md: "0.75rem"
  lg: "1rem"
  xl: "1.25rem"
  2xl: "1.5rem"
  booklet-row: "2.5rem"
  chapter: "4rem"
  grid: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "0.65rem 1.25rem"
  button-primary-hover:
    backgroundColor: "{colors.accent-deep}"
    textColor: "{colors.paper}"
  button-quiet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "0.65rem 1.25rem"
  button-quiet-hover:
    backgroundColor: "{colors.sky-light}"
  button-disabled:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.ink-2}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0.5rem 0.65rem"
  choice:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0.5rem 0.7rem"
  choice-checked:
    backgroundColor: "{colors.sky}"
  callout:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "1rem 1.125rem"
  panel:
    backgroundColor: "{colors.sky-light}"
    rounded: "{rounded.panel}"
    padding: "1.25rem"
  inventory:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "1rem 1.125rem"
  step-card:
    backgroundColor: "{colors.sky-light}"
    rounded: "{rounded.panel}"
    padding: "1rem"
  step-card-done:
    backgroundColor: "{colors.paper}"
  nav-link:
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "0.4rem 0.8rem"
  nav-link-current:
    backgroundColor: "{colors.sky}"
---

# Design System: Second Wind

## Overview

**Creative North Star: "The Instruction Booklet"**

Every screen is a page of a numbered build-instruction booklet. A sky-blue page ruled by a faint 32px module grid carries paper call-out boxes and tinted panels, each closed by a 2px black ink keyline with gently rounded corners. Giant heavy numerals count the moves; each move gets one drawing and one call-out, and every part in a call-out states whether it fits, with the manual page behind the answer. The booklet refuses the software-marketing default of a headline, a screenshot and a row of feature cards: the first thing a visitor sees is step 1 of a real repair.

Colour is functional and sparse. Brick red belongs to the new part, build yellow to the parts inventory, plate gray to what came before, accent blue to actions and to a part that fits. The same four fills, paired with four drawn symbols and four words, make up the verdict law, which nothing else may borrow. Drawings are 2:1 isometric keyline illustrations with flat fills, where the earlier state is ghosted in plate gray and the new part drops in solid.

Depth comes only from keyline panels overlapping each other, never from shadow or gradient. Type is one self-hosted grotesque, Archivo, set heavy for numerals and headings and plain for reading.

**Key Characteristics:**
- Sky page, faint module grid, ink keylines (2px) round every panel, part and field.
- Giant tabular numerals (weight 900) lead every step.
- One drawing and one move per step panel; a plate-gray panel offset behind each step.
- The verdict law: mark, fill and word always travel together.
- Authored SVG marks on a 24 grid at one stroke weight (2.5); no icon fonts, no glyphs.
- Flat colour, no shadows, no gradients; one authored motion.

## Colors

A primary-colour toy palette held in check by black ink: sky ground, paper boxes, and three saturated fills each with exactly one job.

### Primary
- **Instruction Blue** (accent): the action colour. Primary buttons, focus rings, link underlines, the browser accent colour, and the fill of the FITS mark.
- **Pressed Blue** (accent-deep): primary button hover.
- **Link Ink Blue** (accent-ink): link text on paper and sky, where Instruction Blue would be too light for small text.

### Secondary
- **Brick Red** (brick): the new part in every drawing (the belt), the belt glyph's band, and the fill of the INCORRECT mark. Nothing else.
- **Build Yellow** (yellow): the PARTS FOR THIS REPAIR inventory panel, text selection, and the fill of the UNKNOWN mark.

### Neutral
- **Page Sky** (sky): the page ground, the current nav item, a checked choice, and the sky in drawings.
- **Panel Sky** (sky-light): tinted panels, step cards, the drawing panel, fieldsets, and hover on quiet controls.
- **Grid Rule** (grid-rule): the 1px lines of the 32px module grid on the page ground, and nowhere else.
- **Ink** (ink): all text, every keyline, every icon stroke.
- **Slate Ink** (ink-2): secondary text, captions, hints, sources, placeholders.
- **Paper** (paper): call-out boxes, fields, header and footer bands, label tags, finished step cards.
- **Plate Gray** (plate): ghosted earlier states in drawings, the offset panel behind each step, disabled controls, and the fill of the SKIPPED mark.

### Named Rules
**The One Job Rule.** Brick red is the new part, yellow is the inventory, plate gray is the past. If a fill is doing a second job, it is wrong.

**The Verdict Law.** A result is drawn only one way: a 24-grid rounded square in its fill, with its symbol, beside its word. Fits is a blue square with a white tick and FITS; does not fit is a red square with a white X and INCORRECT, as the manual's own drawings mark it; unknown is a yellow square with an ink question mark and UNKNOWN; skipped is a gray square with an ink dash and SKIPPED. Never colour alone, never a symbol in another fill.

## Typography

**Display Font:** Archivo (variable 100 to 900, self-hosted woff2, latin and latin-ext), with system-ui, -apple-system, Segoe UI, sans-serif
**Body Font:** Archivo, same stack
**Label/Mono Font:** ui-monospace, SFMono-Regular, Menlo, monospace, for code only (0.92em)

**Character:** One plain grotesque doing everything, pushed to weight 900 for numerals and 850 for headings, so the booklet reads as printed instructions rather than a magazine. Weight carries hierarchy; there is no second display face.

### Hierarchy
- **Numeral** (900, clamp(3.5rem, 9vw, 6rem), 0.82, -0.04em, tabular): the step number. Medium (the Display size) on step cards and chapter heads above 40rem, the numeral step itself on a phone, small (the top of the Headline size, 2.125rem) in short lists; the home lead numeral is 6rem, 3.5rem on a phone.
- **Display** (850, clamp(2rem, 4.6vw, 3.5rem), 1.12, -0.025em): one page headline, held to about 15ch beside its numeral.
- **Headline** (800, clamp(1.5rem, 3vw, 2.125rem), 1.12): chapter heads.
- **Title** (750, 1.25rem, 1.12): step titles, panel heads, call-out heads, the wordmark, the explainer under a headline and button text.
- **Body** (400, 1.0625rem, 1.55): reading text, held to 70ch. The wordmark on a phone, the part names in the inventory and the explainer on a phone use this size.
- **Label** (850, 0.9375rem, 0.04em, uppercase): verdict words and the inventory panel's heading. Hints, sources and captions that run to a sentence also use this size, in sentence case and at a lighter weight.
- **Caption** (400, 0.875rem, 1.3): the only step below the Label size. Drawing pins and key numbers, manual page cites in the inventory, the Done tag and the small print under a choice. Never below 14px.

### Named Rules
**The Weight Ladder Rule.** Hierarchy moves by weight in steps of 50 (650 links and nav, 700 to 750 names and titles, 800 to 850 headings and labels, 900 numerals and the wordmark), not by adding faces or colours.

**The Uppercase Is A Verdict Rule.** Uppercase with tracking is reserved for verdict words and the inventory heading. It is never used as a small label above a headline.

## Layout

A centred column of 78rem with 1.25rem side gutters on a page ruled by a 32px grid. The home first viewport is a two-column grid (1.7fr and 1fr): the lead (numeral, headline, explainer, drawing panel filling the rest of the column) spans the left; the inventory sits top right with the working check call-out below it. Under 60rem it stacks lead, check, inventory.

Chapters sit 4rem apart, each opened by a headline. Step panels form a booklet grid: one column on a phone, two from 44rem, three from 64rem, with 2.5rem between rows and 1.5rem between columns. A last card that would stand alone spans the free columns so the last row is always full. Each card is as tall as its own content.

Spacing is rem-based on a small reused set (0.35, 0.6, 0.75, 1, 1.25, 1.5rem). Cards and call-outs tighten at 40rem and 30rem: padding drops to 0.75rem, the home numeral to 3.5rem. The home headline stays on the Display size. Breakpoints in use: 30rem, 40rem, 44rem, 60rem, 64rem, and a 36rem container query on drawings.

Drawings put their labels over the art when wide. Under 36rem of drawing width each label becomes a numbered round pin at the same anchor, and the labels move to a numbered key beneath the drawing, so drawing text never drops below 14px.

## Elevation & Depth

Flat. There are no box shadows and no gradients anywhere. Depth is made only by keyline panels overlapping: each step card sits on a plate-gray keyline panel offset 0.6rem down and to the left, the way an instruction booklet stacks a previous step behind the current one. Drawings carry depth by isometric projection and by ghosting, not by lighting.

### Named Rules
**The Paper Stack Rule.** If something needs to lift, put a plate-gray keyline panel behind it. Never a shadow, never a gradient.

## Shapes

Every surface is a rectangle closed by a 2px ink keyline (the warning box takes 3px). Corners are gently rounded and step down with size: 8px for panels, call-outs, buttons, cards and photos; 6px for fields, choices, check rows, drawing labels and state boxes; 4px for the small Done tag and the verdict mark's square. Pins and key numbers are 1.625rem circles. Dashed 2px ink outlines mean something is not yet there: empty and waiting states, missing information, and in drawings the place where a part goes (dash 7 6). Rules inside panels (inventory rows, table rows) are 2px solid ink.

Icons are authored SVG on a 24 grid, ink stroke 2.5, round caps and joins: tick, X, question, dash, arrow, belt, warning, look (eye), unplug, and the wordmark platter.

## Components

### Buttons
Chunky, inked, pressable.
- **Shape:** gently rounded (8px) with a 2px ink keyline.
- **Primary:** Instruction Blue with paper text, 1.25rem at weight 800, padding 0.65rem 1.25rem, an arrow icon in currentColor when it leads onward.
- **Hover / Focus:** hover deepens to Pressed Blue; active nudges down 1px; focus is a 3px Instruction Blue outline offset 2px.
- **Quiet:** paper with ink text, hover Panel Sky.
- **Disabled:** plate gray with slate text, not-allowed cursor.

### Chips (verdict badges)
- **Style:** the verdict mark (22px, 28px large) beside its word in the Label style, ink text, no container.
- **State:** four results only, per the Verdict Law; a screen reader hears the plain word (fits, does not fit, unknown, skipped).

### Cards / Containers
- **Call-out:** paper, 2px ink keyline, 8px corners, 1rem 1.125rem padding. The box that states a part and its verdict, or holds a working form.
- **Panel:** Panel Sky, same keyline and corners, 1.25rem padding.
- **Inventory:** Build Yellow, same keyline, an uppercase heading, rows ruled by 2px ink lines, each row a red belt glyph, the part, its claim, its badge and its manual page.
- **Shadow Strategy:** none; see Elevation & Depth.

### Inputs / Fields
- **Style:** paper, 2px ink keyline, 6px corners, 0.5rem 0.65rem padding, full width up to 32rem in forms; labels at weight 800 above, hints in slate below.
- **Choice rows:** a radio inside a keyline row; hover Panel Sky, checked Page Sky, focus ring drawn on the row.
- **Focus:** 3px Instruction Blue outline, 2px offset.
- **Disabled:** plate gray with slate text. Placeholder text is slate at full opacity.
- **States:** waiting and empty results sit in a dashed paper box; an error turns the dash solid with a warning sign.

### Navigation
- **Style:** a paper header band closed by an ink rule below; the wordmark (platter sign and Second Wind at weight 900) left, links right at weight 650.
- **States:** links carry a transparent 2px border; hover inks the border on Panel Sky; the current page inks the border on Page Sky.
- **Mobile:** under 40rem everything holds one line, padding tightens, and long link names swap for short ones.

### Step Card (signature)
One move per card on a plate-gray offset panel: a medium numeral and title, one drawing in a paper keyline frame, an optional call-out (unplug, the new part with its badge and page, or an unknown size), then the step lines, each with an optional Check line led by the look sign. A finished step turns its card paper and tags lines Done. The manual page is cited once above the run, not on every card.

### Keyline Drawing (signature)
2:1 isometric, 2px ink strokes that do not scale, flat fills: paper tops, plate sides, the new part solid in brick red, the earlier state ghosted in plate gray, a dashed outline where the part goes, and a dashed arrow (dash 9 8) along its path. Labels are HTML tags on paper with leaders ending in an ink dot. Where a drawing compares alternatives, the verdict mark may sit in the drawing at 56px to 70px, as the manual's own drawings do.

### Motion
One authored motion: on the home drawing the new belt drops 44px by 55px along its arrow in 700ms ease-out after a 200ms delay, once, and only when the visitor has not asked for reduced motion. Everything else is static.

## Do's and Don'ts

### Do:
- **Do** close every panel, call-out, field and photo with a 2px ink keyline and 8px (panels) or 6px (fields) corners.
- **Do** lead every step with a giant tabular numeral at weight 900, and give each step one drawing and one move.
- **Do** draw every result with the verdict mark, its fill and its word together, with the manual page beside it.
- **Do** keep brick red for the new part, yellow for the inventory, plate gray for the past and disabled.
- **Do** make depth by stacking a plate-gray keyline panel behind, offset 0.6rem.
- **Do** draw icons as authored SVG on a 24 grid at stroke 2.5 in ink.
- **Do** use a dashed ink outline for anything not yet there: waiting states, missing facts, a part's empty place.

### Don't:
- **Don't** use box shadows, gradients or blur anywhere.
- **Don't** show a result by colour alone, or put a verdict fill or symbol to any other use.
- **Don't** open the home page with a headline, a screenshot and a row of feature cards.
- **Don't** use toy-brand cues: no studded bricks, no minifigures.
- **Don't** add a second display face, icon fonts or emoji glyphs.
- **Don't** put a small uppercase label above a headline.
- **Don't** animate anything beyond the one part drop, and never without the reduced-motion guard.
