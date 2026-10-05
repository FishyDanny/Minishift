---
name: Minishift marketing site
description: A duplicate docket book for Australian rosters: carbonless sheets in canary, white and rose, with a red slash wherever the solver says no.
colors:
  ink: "#111318"
  ink-soft: "#3a3d46"
  sheet-white: "#f7f7f5"
  sheet-canary: "#ffe14a"
  sheet-rose: "#f5b5b9"
  carbon-blue: "#1d3dd0"
  void-red: "#c4201a"
  void-red-deep: "#a8160f"
typography:
  display:
    fontFamily: "League Gothic Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(3.25rem, 9.4vw, 6rem)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "0.002em"
  headline:
    fontFamily: "League Gothic Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(2.75rem, 6.6vw, 5.25rem)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "0.005em"
  title:
    fontFamily: "League Gothic Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(1.9rem, 3.2vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "0.005em"
  body:
    fontFamily: "Public Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Public Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.07em"
  button:
    fontFamily: "League Gothic Variable, Arial Narrow, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.04em"
  entry:
    fontFamily: "Courier Prime, Courier New, monospace"
    fontSize: "1.125rem"
    fontWeight: 700
    letterSpacing: "-0.01em"
rounded:
  none: "0"
spacing:
  gutter-sm: "20px"
  gutter-md: "32px"
  gutter-lg: "40px"
  sheet-y: "96px"
  sheet-y-wide: "112px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet-canary}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "8px 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.carbon-blue}"
    textColor: "#ffffff"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "8px 24px"
    height: "48px"
  button-inverse:
    backgroundColor: "{colors.sheet-canary}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "8px 24px"
    height: "48px"
  docket:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  field:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.ink}"
    typography: "{typography.entry}"
    rounded: "{rounded.none}"
    padding: "27px 14px 12px"
---

# Design System: Minishift marketing site

## Overview

**Creative North Star: "The Duplicate Docket Book"**

The site is one Australian duplicate docket book, the numbered carbonless kind a café owner signs a supplier's delivery in, or a bookkeeper keeps in a drawer. Every section is a full-bleed sheet in canary, white or rose, joined to the one above by a scalloped perforation, and the whole book closes on an ink-black back cover. Everything on a sheet is built the way a printed form is built: one-pixel ink rules, boxes with their small label sitting inside the corner, entries typed in carbon blue.

Minishift's single act is refusing a bad roster, so the system has exactly one dramatic gesture: the red slash a bookkeeper rules through a bad docket and leaves in the book. It appears over the roster check on the home page and across the headline of the 404 page. Everywhere else the page is calm, flat and ruled. It deliberately rejects the calendar-screenshot SaaS page, the cream-and-serif editorial page, and any card-and-shadow template.

**Key Characteristics:**

- Colour at page scale: sheets are canary, white or rose fields, never accents on a neutral page.
- Printed forms, not paper simulation: flat ink rules, perforation scallops and half-circle stub notches; no bevels, grain or blur.
- Red ink means refusal and nothing else; carbon blue means filled in or operable.
- Condensed capitals for everything printed, a plain grotesque for reading, a typewriter face for entries.
- Square corners throughout. Depth comes from sheets stacked, never from shadows.

## Colors

A three-sheet palette (canary, white, rose) printed in ink, filled in with carbon blue, with one rationed red.

### Primary

- **Canary Sheet** (#ffe14a): the attention sheet. Hero, early access offer, inner-page intros, the mobile action bar, the back cover's headline and button. Ink on it is 14.3:1.
- **Ink** (#111318): rules, text, primary buttons, bars (hours worked), the back cover.

### Secondary

- **Carbon Blue** (#1d3dd0): anything filled in or operable: entries, ticks, the slider thumb, the passed state of the roster check, button hover, focus on sliders. 7.4:1 on white, 6.1:1 on canary, 4.6:1 on rose.
- **Void Red** (#c4201a): the slash, the stolen hours of a refused shift, the wall where a limit stops. Graphics and large type only.
- **Void Red, deep** (#a8160f): the text version of red (the refused status, "Rest 7h", "Under 10h"). 7.0:1 on white, 5.8:1 on canary.

### Tertiary

- **Rose Sheet** (#f5b5b9): the middle sheet. The features docket sits on it; also the FAQ on the early access page and the availability box on the privacy page. Ink on it is 10.8:1. Never carries red text.

### Neutral

- **Sheet White** (#f7f7f5): the reading sheet and the surface of every docket. Cool, not cream.
- **Ink Soft** (#3a3d46): secondary text, 10:1 on white and 6.3:1 on rose.

### Named Rules

**The Red Ration Rule.** Red ink exists only where the solver says no: the diagonal slash, the stolen hours, the refused wall in the limit drawings, the "Refused" tag. Not on buttons, not on links, not on serial-style details. If a second red thing appears in a view, it is wrong.

**The Entry Rule.** Carbon blue marks what a person or machine filled in or can operate. A static decoration is never blue.

**The Sheet Rule.** A sheet sets its own colour once and everything inside inherits it. Reading-heavy sheets are white; offers and attention are canary; the middle of the book is rose. Two sheets of the same colour never touch.

## Typography

**Display Font:** League Gothic Variable (with Arial Narrow)
**Body Font:** Public Sans Variable (with system sans)
**Entry Font:** Courier Prime, bold (with Courier New)

**Character:** League Gothic is the face of printed form titles and municipal notices: tall, narrow and heavy, set in capitals so a six-rem headline fits in two lines. Public Sans is the plain government-form grotesque for reading. Courier Prime in blue is the typed entry: times, the email address, the "made for" field.

### Hierarchy

- **Display** (400, clamp 3.25rem to 6rem, 0.94): the H1 on home, early access and privacy. Always uppercase, balanced across two lines on desktop.
- **Headline** (400, clamp 2.75rem to 5.25rem, 0.94): section H2s, the back cover line.
- **Title** (400, clamp 1.9rem to 2.5rem, 0.94): ledger row titles, FAQ questions, privacy clause titles.
- **Body** (400, 17px, 1.6): reading text at 36 to 44rem measure; secondary text in Ink Soft.
- **Label** (700, 12px, 0.07em, uppercase): field labels inside the corner of a box, and definition terms. Never above a heading as a kicker.
- **Entry** (Courier Prime 700, 13px to 20px, carbon blue): filled-in values and measured labels on the drawings.

### Named Rules

**The Printed Title Rule.** Anything that would be printed on the form (titles, buttons, the wordmark) is League Gothic capitals. Anything a person wrote is Courier in blue. Sentences are Public Sans. No other pairing.

**The No Kicker Rule.** A small tracked label never sits above a heading to announce it. Labels live inside boxes as field labels.

## Layout

A 1280px container with 20px, 32px and 40px gutters. Sheets are full-bleed and separated by 96px (112px from the small breakpoint) of vertical padding. Section heads sit in a two-column split (heading left, support copy right) and everything beneath is a ruled list or a docket. The first viewport is a headline across the full container above one docket object whose body (the roster check) fills the left and whose tear-off stub (the copy and the actions) sits on the right at 21.5rem. Below 64rem the stub moves above the body so the action is on screen first. The mobile header is a logo row over a four-cell link strip, and a fixed canary action bar steps aside whenever another copy of the same action is on screen.

## Elevation & Depth

There are no shadows. Depth is a stack of sheets: a docket shows two further copies peeking out along its bottom edge (rose then white, or canary then white on a rose sheet), drawn as bordered rectangles, and sheets are joined by a scalloped perforation, not a shadow or gradient. Hover and press are colour and a one-pixel nudge.

### Named Rules

**The Perforation Rule.** One sheet is torn from the next along a row of 14px scallops in the sheet above's colour. A stub is torn from its docket along a dashed 2px line with a half-circle bitten out at each end.

## Shapes

Square. Every box, button, bar, input and docket has a zero radius. The only curves are the perforation scallops and the stub notches (9px half-circles). Rules are one pixel for form lines, two pixels for the heavy rule under a header strip or the dashed perforation. Boxes are built from borders so the label can sit inside the top-left corner (0.4rem down, 0.6rem in).

## Components

### Buttons

- **Shape:** rectangular, 2px ink border, 48px minimum height, 24px side padding, League Gothic 1.4rem capitals with 0.04em tracking and an authored arrow.
- **Primary:** ink fill, canary text. Hover turns it carbon blue with white text; press nudges 1px.
- **Secondary:** transparent with ink border; hover fills ink with canary text.
- **Inverse:** canary fill with ink text, for the ink back cover. Hover turns white.
- **Focus:** 3px carbon-blue outline at 3px offset (canary on the ink sheet).

### Docket and stub

The hero object. A white sheet with a 1px ink border; the stub is a column or band separated by the perforation. Everything inside is a field: a bordered box with the label inside its corner and the value beneath.

### Fields and the check record

Field labels are 12px bold capitals. Values are Public Sans bold (verdicts) or Courier Prime (entries). Verdict marks are authored 18px SVG ticks (carbon) and crosses (deep red).

### Roster check (signature component)

A 32-hour scale from Tuesday noon, ticked hourly with ghost ticks and labelled every four hours. Hours worked are ink bars; the rule is a dashed outline (solid blue once met); rest taken is ink hatching; the hours a shift steals are solid red; dimension lines with end ticks carry the measured labels in Courier. A carbon-blue range control moves Wednesday's start, and the slash is revealed left to right when refused and withdrawn when the rest reaches 10 hours.

### Ledger rows

Rules with content: a title cell and a detail cell split by a one-pixel vertical rule inside a docket (features), or open rows ruled top and bottom on a white sheet (limits, privacy, FAQ). The FAQ uses native disclosure with an authored plus that loses its vertical stroke when open.

### Navigation

A printed header strip under a 2px ink rule: wordmark (two offset shift bars plus League Gothic capitals), four text links and a primary button. The current page is underlined. Below 768px the links become a four-cell strip with one-pixel dividers and the current page filled ink.

## Do's and Don'ts

### Do:

- **Do** colour a section by setting its sheet once; let rules, boxes and entries inherit it.
- **Do** put field labels inside the corner of a box and typed values beneath them.
- **Do** draw diagrams in the roster-check vocabulary: ink bars, dashed rules, hatching, dimension lines with Courier labels, red only for what is refused.
- **Do** keep to one red slash per view; the red hatching in a drawing marks hours that are refused, not a second slash.
- **Do** keep every control at least 44px tall and every focus ring visible on its own sheet colour (ink ring on the slider thumb, carbon blue elsewhere, canary on the ink sheet).

### Don't:

- **Don't** use shadows, blur, gradients, rounded corners or glass anywhere.
- **Don't** put red on buttons, links or decorative details.
- **Don't** use cream, parchment or a serif display face; the ground is cool white and canary.
- **Don't** place a small tracked label above a heading, or number sections for decoration.
- **Don't** replace the League Gothic wordmark and buttons with a system face.
