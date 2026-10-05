---
name: Minishift marketing site
description: One working day seen as sky. Every hour is a flat colour, a shift is a lit bar laid over it, rest is the dark kept clear, and a refusal is the colour switched off as ink hatching.
colors:
  night: 'oklch(0.19 0.06 272)'
  night-2: 'oklch(0.27 0.09 272)'
  blue-hour: 'oklch(0.44 0.17 262)'
  dawn: 'oklch(0.8 0.14 55)'
  morning: 'oklch(0.92 0.11 98)'
  noon: 'oklch(0.88 0.075 225)'
  afternoon: 'oklch(0.85 0.15 78)'
  dusk: 'oklch(0.85 0.09 8)'
  rose: 'oklch(0.62 0.2 8)'
  violet: 'oklch(0.4 0.15 300)'
  lit: 'oklch(0.99 0.004 95)'
  ink: 'oklch(0.19 0.06 272)'
  ink-soft: 'oklch(0.31 0.05 272)'
typography:
  display:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(2.5rem, 6.7vw, 5.1rem)'
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: '-0.03em'
  headline:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(2.15rem, 4.6vw, 3.75rem)'
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: '-0.025em'
  title:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(1.4rem, 2.1vw, 1.75rem)'
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: '-0.015em'
  body:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.125rem'
    fontWeight: 450
    lineHeight: 1.55
  label:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.8125rem'
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: '0.06em'
  button:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.125rem'
    fontWeight: 700
    lineHeight: 1.1
  lede:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.1875rem'
    fontWeight: 450
    lineHeight: 1.55
  small:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.9375rem'
    fontWeight: 450
    lineHeight: 1.6
  nav:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.0625rem'
    fontWeight: 600
    lineHeight: 1.2
  wordmark:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.65rem'
    fontWeight: 800
    lineHeight: 1
    letterSpacing: '-0.03em'
  figure:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '2rem'
    fontWeight: 800
    lineHeight: 1
    letterSpacing: '-0.02em'
  verdict:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1.5rem'
    fontWeight: 800
    lineHeight: 1
    letterSpacing: '-0.01em'
  measure:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 800
    lineHeight: 1
  caption:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 450
    lineHeight: 1.5
  display-state:
    fontFamily: 'Jost Variable, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(2.75rem, 10vw, 5.5rem)'
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: '-0.03em'
rounded:
  none: '0px'
  disc: '50%'
spacing:
  gutter-sm: '20px'
  gutter-md: '32px'
  gutter-lg: '40px'
  field-y: '96px'
  field-y-wide: '112px'
components:
  button-primary:
    backgroundColor: '{colors.night}'
    textColor: '{colors.lit}'
    typography: '{typography.button}'
    rounded: '{rounded.none}'
    padding: '8px 18px'
    height: '52px'
  button-primary-hover:
    backgroundColor: '{colors.blue-hour}'
    textColor: '{colors.lit}'
  button-secondary:
    backgroundColor: '{colors.lit}'
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.none}'
    padding: '8px 18px'
    height: '52px'
  button-inverse:
    backgroundColor: '{colors.dawn}'
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.none}'
    padding: '8px 18px'
    height: '52px'
  lit-bar:
    backgroundColor: '{colors.lit}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '16px 20px'
  verdict-refused:
    backgroundColor: '{colors.night}'
    textColor: '{colors.lit}'
    typography: '{typography.title}'
    rounded: '{rounded.none}'
    height: '48px'
  verdict-proposed:
    backgroundColor: '{colors.lit}'
    textColor: '{colors.ink}'
    typography: '{typography.title}'
    rounded: '{rounded.none}'
    height: '48px'
  sun-disc:
    backgroundColor: '{colors.lit}'
    rounded: '{rounded.disc}'
    size: '44px'
  sun-disc-met:
    backgroundColor: '{colors.afternoon}'
---

# Design System: Minishift marketing site

## Overview

**Creative North Star: "The Shift Sky"**

The site is one working day seen as sky. Every hour of the day has its own flat colour, the way a roster legend colours early, day, late and night shifts, and the page is that legend taken to full scale: sections are full-bleed fields taken in the order the day passes, dawn, morning, noon, afternoon, dusk, and the page ends at night. A shift is a lit bar laid over the sky. Rest is the dark that has to stay clear after it. The solver refusing a roster is the one place the sky is switched off: ink with white hatching where a shift would steal the night.

Because the world is made of hours, the hour is its module. The check on the home page runs 32 hours from Tuesday noon, the limit drawings are built from counted hour cells, and a 24-cell day strip is the thin edge at the top of every page and the top of the night footer. Everything else is quiet: ruled lists, white lit bars, one heavy geometric sans. It rejects the calendar-screenshot SaaS page, the cream-and-serif editorial page, and every paper-form world (duplicate books, dockets, binders, tags, timetables, survey plans) that sibling sites already own.

**Key Characteristics:**

- Colour at page scale: each section is one field of the day, never an accent on a neutral page.
- Lit and unlit: colour is permission, ink hatching with white lines is refusal, and nothing else uses the hatching.
- The hour is the module: cells, ticks, the 32-hour axis and the 24-cell day strip share one unit.
- Everything drawn over the sky carries a white edge so it reads on every hour colour; measures and labels sit on the field, in ink.
- Square bars and cells; the only curves are the sun disc, the disclosure discs and the check marks.
- One family, Jost, heavy for titles and regular for reading. No shadows, no gradients, no glass.

## Colors

A day of hard-stepped sky colours, one ink, one white. All values are oklch so the steps stay even; every sky colour is a flat fill, never blended.

### Primary

- **Dawn** (oklch(0.8 0.14 55)): the first field of every page and the header. Apricot-coral. The hero, the inner-page heroes, the inverse button and the headline on the night footer. Ink on it is 9.5:1.
- **Night** (oklch(0.19 0.06 272)): the last field, the primary button, the rest cells, ink for all text and the heavy rules. Ink-indigo, never pure black.

### Secondary

- **Morning** (oklch(0.92 0.11 98)): butter. The limits section on home, the early access section on the inner page. Ink on it is 14.8:1.
- **Noon** (oklch(0.88 0.075 225)): pale sky. The features section, the privacy reading field, the FAQ on the early access page. Ink on it is 13.2:1.
- **Afternoon** (oklch(0.85 0.15 78)): amber. The early access section on home and the lit state of the sun disc once the rest is met. Ink on it is 11.4:1.
- **Dusk** (oklch(0.85 0.09 8)): pink. The FAQ on home. Ink on it is 11.2:1.

### Tertiary

- **Blue Hour** (oklch(0.44 0.17 262)): the hour before dawn on every sky; the primary button on hover (white text, 7.8:1) and the text caret.
- **Rose** (oklch(0.62 0.2 8)) and **Violet** (oklch(0.4 0.15 300)): the 6pm and 7pm cells of the sky. They exist only as hours of the day and never carry state, text or a button.
- **Night II** (oklch(0.27 0.09 272)): the 8pm and 9pm cells, and the first hours of the day strip.

### Neutral

- **Lit** (oklch(0.99 0.004 95)): a shift bar, the secondary button, the rest outline and the casing around anything drawn over the sky. A cool, slightly warm white.
- **Ink** (oklch(0.19 0.06 272)): text and rules; the same value as Night. **Ink Soft** (oklch(0.31 0.05 272)) is secondary text: 6.8:1 on dawn, 9.4:1 on noon.

### Named Rules

**The Lit and Unlit Rule.** Colour means the sky is on. Ink with white hatching (-45deg, 2.5px white every 8px) means the solver said no, and it is used only for the stolen hours of a refused shift, the refused verdict, and the single unlit cell in the limit drawings. It never decorates, never marks a disabled control, and never appears twice for one refusal beyond the hours it actually covers.

**The Day Order Rule.** Fields appear in the order of the day. Dawn first, night last, and no two touching sections share a colour. Home runs dawn, morning, noon, afternoon, dusk, night; the early access page runs dawn, morning, noon, night; privacy runs dawn, noon, night.

**The Legend Rule.** The hour colours are a key, not a mood: the ramp is fixed (hours 0 to 4 night, 5 blue hour, 6 dawn, 7 to 9 morning, 10 to 15 noon, 16 and 17 afternoon, 18 rose, 19 violet, 20 and 21 night II, 22 and 23 night) and is always read with numerals beside it.

## Typography

**Display, Body and Label Font:** Jost Variable (self-hosted via `@fontsource-variable/jost`, weight axis 100 to 900, with ui-sans-serif and system-ui as fallback). The 404 page loads the same latin file from `public/fonts/`.

**Character:** Jost is a geometric sans with round bowls, which echo the sun disc and the hour cells. Heavy sentence-case titles sit tight (-0.03em) and large; body copy sits at weight 450 so small text holds on coloured fields. One family does everything.

### Hierarchy

- **Display** (800, clamp 2.5rem to 5.1rem, 0.98): the H1 on home, early access and privacy. Sentence case, balanced across two lines on desktop.
- **Headline** (800, clamp 2.15rem to 3.75rem, 1.02): section H2s. The night footer line runs larger (up to 5rem) in Dawn.
- **Title** (700, clamp 1.4rem to 1.75rem, 1.1): list row titles inside lit bars, FAQ questions, privacy clause titles, the check's title.
- **Body** (450, 18px, 1.55): reading text at 34 to 44rem measure. Secondary text is 17px in Ink Soft, set at weight 450.
- **Label** (700, 13px, 0.06em, uppercase): definition terms and the small descriptor after the check's title. Never above a heading as a kicker.
- **Lede** (450, 19px, 1.55): the supporting paragraph under a display or headline. **Small** (450, 15px, 1.6) and **Caption** (450, 14px) are secondary notes.
- **Figures** (800): measures on the axis (**Measure**, 16px, "Needs 10h", "Rest 7h"), the start-time readout (**Figure**, 32px) and the verdict tag (**Verdict**, 24px), set in the same family with tabular figures. **Nav** (600, 17px) and **Wordmark** (800, 26px) set the header.
- **Display, state page** (800, clamp 2.75rem to 5.5rem): the 404 headline, which is allowed to run slightly larger because it stands alone.

### Named Rules

**The One Family Rule.** Jost for everything, varied by weight and size only. No second face, no monospace.

**The No Kicker Rule.** A small tracked label never sits above a heading to announce it. Labels sit inside boxes as terms, or trail a title on the same line.

## Layout

A 1280px container with 20px, 32px and 40px gutters (a `--gutter` property that steps at 640px and 1024px). Fields are full-bleed and separated by 96px of vertical padding (112px from the small breakpoint). Section heads are a two-column split on desktop (heading left, support copy right), with everything beneath a ruled list: 2px ink rules above and below each row.

A `bleed-grid` (a 1200px centre column between two flexible gutter columns) lets one object run edge to edge while its labels stay on the container. The hero uses it for the roster check: the sky ribbon spans the whole viewport, the axis, measures, rail and checks stay in the centre column, and every position on the axis is a custom property in hours from Tuesday noon over a 32-hour span.

The first viewport on desktop is the header strip, a two-line H1, the supporting copy at left with the action at right, then the check and its ribbon. On mobile the order is the same, stacked: logo row over a four-cell link strip, H1, copy, the two buttons full width, then the check, whose ribbon keeps the same 32-hour scale over the narrower width with the times moved out of the bars into a text record. Below 1024px the times leave the bars, below 768px the axis labels thin to every eight hours and the rail sits full width under the axis. A fixed white action bar steps aside whenever another copy of the same action is on screen.

## Elevation & Depth

There are no shadows. Depth is made of edges: a lit bar has a 2px ink outline, and anything drawn over the sky (the rest block, the keep-clear window, the stalk and the midnight line) carries a white casing, the way a map draws a road over terrain, so it separates from whatever hour colour is behind it. State is a colour step or a hatch, never a lift.

### Named Rules

**The Casing Rule.** Over the sky, shapes carry a white edge; on a field, shapes carry an ink edge. Text and measures never sit on the sky: they sit on the field above or below it.

## Shapes

Square. Bars, cells, buttons, tags and lists have zero radius. The only curves are circles: the sun disc (44px with a 3px ink ring and an ink dot), the disclosure discs on the FAQ, and the check and cross marks. Rules are 2px ink for lists, headers and bars, 1px white at 28% for the lines between hour cells. A dashed 2px ink edge means required and not yet met (the 10-hour keep-clear window); the same edge solid means met.

## Components

### Buttons

A bar with one lit hour cell at its end.

- **Shape:** rectangular, 2px ink border, 52px minimum height. The label (18px, 700) sits in a padded bar; a 50px cell with a 2px left rule holds an authored arrow.
- **Primary:** Night bar with Lit label text, Lit cell. Hover turns the bar Blue Hour and the cell Afternoon, and the arrow slides 3px. Press nudges 1px.
- **Secondary:** Lit bar with Ink text and a transparent cell. Hover fills Morning and turns the cell Ink with a Lit arrow.
- **Inverse:** Dawn bar with Ink text and a Lit cell, for the night footer. Hover turns the bar Lit and the cell Dawn.
- **Focus:** 3px outline at 3px offset in Ink (Dawn on the night field).

### Lit bar

A shift on the page: Lit fill, 2px ink outline, ink text. Used for the roadmap quote, the features list titles (each bar is only as wide as its title, so the list reads as a roster of shifts of different lengths), the Made for tag, the tick boxes and the privacy availability panel.

### Roster check (signature component)

A 32-hour axis from Tuesday noon, laid as hour columns of sky across the full page width. Tuesday close and Wednesday open are Lit bars with their times inside on wide screens. A keep-clear window is dashed in Ink with a white casing, solid once met. Rest taken is a Night block with hour ticks and a Lit edge; the hours a shift would steal are Ink hatching with white lines, in the bar and in the rest lane at the same x. Measures ("Needs 10h" above, "Rest 7h" below) sit on the field with end ticks. A vertical stalk joins the start of Wednesday's bar to the sun disc on a rail below the axis, so the control and the shift are one thing. The verdict tag is Night with a hatched swatch when refused and Lit with an Afternoon check swatch when proposed. A text record ("Tue 3:00pm to 11:30pm. Wed 6:30am to 2:30pm. Rest 7h, 10h needed.") and three check rows carry the same result without the drawing. The sky sweeps in once on load and the hatching is ruled in from the left whenever a refusal appears; both stop under reduced motion.

### Sun disc and rail

A native range input (5:00am to 11:00am in half hours) made invisible and laid over a rail aligned to the axis; its visible thumb is the 44px sun disc, Afternoon once the rest is met. Keyboard focus draws a 3px ring around the disc. The label and the start-time readout sit left on desktop and above the rail on mobile.

### Limit drawings

The three documented limits drawn in hour cells: a 12-cell lit bar with the thirteenth cell hatched over a strip of the day's sky; a block of 152 lit cells (19 columns of 8) with one hatched column; a lit bar, ten Night cells, a lit bar, with a 10h measure above and the sky below.

### Ledger rows and FAQ

Rows are ruled top and bottom in 2px ink with no container. FAQ questions use native disclosure with a 32px disc that fills Ink when open and loses the vertical stroke of its plus.

### Navigation

A header strip under the 24-cell day strip: the offset-bars wordmark (a solid bar over a lit bar, Dawn in the lit bar on night), four text links, one primary button. The current page is underlined 3px. Below 768px the links become a four-cell strip with 2px dividers and the current page filled Night.

## Do's and Don'ts

### Do:

- **Do** set a section's colour once on its field and let everything inside inherit it.
- **Do** keep text and measures on the field and shapes on the sky, with a white casing on anything over the sky.
- **Do** draw new diagrams in hour cells: lit for hours worked, Night for rest, hatched for refused.
- **Do** pair every hour colour with numerals, and every refusal with the word and the hatching, so colour is never the only carrier.
- **Do** keep every control at least 44px tall and every focus ring visible on its own field (Ink on light fields, Dawn on Night).

### Don't:

- **Don't** use shadows, blur, gradients or glass; stepped flat colour is the whole palette.
- **Don't** use red, or any warm alarm colour, for state. Rose and Violet are hours of the evening, not warnings.
- **Don't** use the hatching for anything the solver has not refused.
- **Don't** put a small tracked label above a heading, or number sections.
- **Don't** put text on the sky ribbon, or add a second typeface.
- **Don't** reuse a paper-form world (duplicate book, docket, binder, tag, timetable, survey plan); the sky is this site's own.
