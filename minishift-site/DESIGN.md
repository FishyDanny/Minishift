---
name: Minishift marketing site (professional version)
description: Calm, ruled, business-grade workforce software. A cool near-white page, one petrol-blue accent and one grotesk, with the working roster check as the proof.
colors:
  ground: 'oklch(99% 0.003 240)'
  panel: 'oklch(100% 0 0)'
  band: 'oklch(97.2% 0.006 240)'
  ink: 'oklch(22% 0.03 255)'
  ink-2: 'oklch(40% 0.025 255)'
  ink-3: 'oklch(50% 0.022 255)'
  line: 'oklch(91% 0.008 250)'
  line-strong: 'oklch(82% 0.012 250)'
  accent: 'oklch(46% 0.115 235)'
  accent-strong: 'oklch(38% 0.105 235)'
  accent-wash: 'oklch(96% 0.02 235)'
  ok: 'oklch(44% 0.105 160)'
  ok-wash: 'oklch(96% 0.035 160)'
  ok-line: 'oklch(78% 0.08 160)'
  bad: 'oklch(48% 0.17 28)'
  bad-wash: 'oklch(96% 0.03 25)'
  bad-line: 'oklch(80% 0.08 25)'
  deep: 'oklch(20% 0.04 255)'
  deep-line: 'oklch(36% 0.04 255)'
  deep-text: 'oklch(93% 0.01 250)'
  deep-muted: 'oklch(80% 0.02 250)'
typography:
  display:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: 'clamp(2.125rem, 1.55rem + 1.7vw, 2.875rem)'
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: '-0.025em'
  headline:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: 'clamp(1.75rem, 1.3rem + 1.4vw, 2.5rem)'
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: '-0.02em'
  title:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '1.1875rem'
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: '-0.01em'
  lead:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '1.1875rem'
    fontWeight: 400
    lineHeight: 1.65
  body:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 600
    lineHeight: 1.4
  control:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '0.9375rem'
    fontWeight: 600
    lineHeight: 1.25
  note:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '0.8125rem'
    fontWeight: 400
    lineHeight: 1.5
  chart:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 600
    lineHeight: 1.25
  axis:
    fontFamily: 'Schibsted Grotesk Variable, ui-sans-serif, system-ui, Segoe UI, sans-serif'
    fontSize: '0.6875rem'
    fontWeight: 400
    lineHeight: 1
rounded:
  sm: '3px'
  md: '4px'
  lg: '6px'
spacing:
  section-sm: '56px'
  section-md: '80px'
  section-lg: '96px'
  gutter-sm: '20px'
  gutter-md: '32px'
  gutter-lg: '40px'
  rail: '192px'
components:
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.panel}'
    rounded: '{rounded.md}'
    padding: '12px 20px'
    height: '48px'
  button-primary-hover:
    backgroundColor: '{colors.accent-strong}'
  button-outline:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
    padding: '12px 20px'
    height: '48px'
  button-inverse:
    backgroundColor: '{colors.deep-text}'
    textColor: '{colors.deep}'
    rounded: '{rounded.md}'
    padding: '12px 20px'
    height: '48px'
  check-panel:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.ink}'
    rounded: '{rounded.lg}'
  verdict-refused:
    backgroundColor: '{colors.bad-wash}'
    textColor: '{colors.bad}'
    rounded: '{rounded.md}'
    padding: '5px 11px 5px 8px'
  verdict-proposed:
    backgroundColor: '{colors.ok-wash}'
    textColor: '{colors.ok}'
    rounded: '{rounded.md}'
    padding: '5px 11px 5px 8px'
  scope-note:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
    padding: '20px 24px'
---

# Design System: Minishift marketing site (professional version)

## Overview

**Creative North Star: "The Plain Statement"**

This is the third version of the site and the quiet one: software a payroll officer would trust on first sight. It makes one argument in order. It says what the three limits are, shows the real check refusing a roster, explains how the week is built, then states where the product stops. Nothing on the page is a metaphor. The proof is the working tool, drawn to scale, and the disclaimers sit where a sceptical reader looks for them.

The page is a ruled report. Every section sits under a hairline with a short label in a left margin and the content beside it, on a strict grid, in one grotesk and one blue. Colour is rationed. The accent appears on the primary action, links, the three limit figures and the shift bars. Green and red exist only inside the roster check, always beside a word and an icon.

The old live look (forest green, cream, serif, clay red) and the bolder "world" redesign are both anti-references. It does not use a themed world, a card grid, gradients, shadows, or decorative icons.

**Key Characteristics:**

- Cool near-white ground, ink blue-slate text, hairline rules, one petrol-blue accent.
- One variable grotesk: semibold for headings, regular for reading.
- Left label rail plus content column, on a 1200px container.
- Flat surfaces: 1px rules and 3 to 6px radii, no shadows.
- The roster check is the hero object and carries the only meaning colours.
- A deep ink band closes every page.

## Colors

A restrained palette: tinted neutrals, one accent, and two state colours that live inside one component.

### Primary

- **Petrol Blue** (oklch(46% 0.115 235)): the one brand accent. Primary buttons, links, the three limit figures, the shift bars, the logo mark and the focus ring. About 6.9:1 against white text.
- **Deep Petrol** (oklch(38% 0.105 235)): the primary button's hover state.
- **Petrol Wash** (oklch(96% 0.02 235)): text selection and the slider thumb hover.

### Neutral

- **Cool Paper** (oklch(99% 0.003 240)): the page ground.
- **Bright Panel** (oklch(100% 0 0)): the roster check, outline buttons, the scope note and the included list, one step above the ground.
- **Cool Band** (oklch(97.2% 0.006 240)): alternate section ground (features, questions).
- **Ink Slate** (oklch(22% 0.03 255)): headings and strong text, 16.8:1 on the ground.
- **Slate Text** (oklch(40% 0.025 255)): reading text, 8.9:1.
- **Slate Meta** (oklch(50% 0.022 255)): labels, notes and axis text. 5.5:1 or better on every ground it sits on.
- **Hairline** (oklch(91% 0.008 250)) and **Strong Hairline** (oklch(82% 0.012 250)): row rules and panel borders.
- **Deep Ink** (oklch(20% 0.04 255)) with **Deep Text** (oklch(93% 0.01 250)), **Deep Muted** (oklch(80% 0.02 250)) and **Deep Line** (oklch(36% 0.04 255)): the closing footer band only.

### State (roster check only)

- **Proposed Green** (oklch(44% 0.105 160)) on **Green Wash** (oklch(96% 0.035 160)): the check passes. Also the rest bar.
- **Refused Red** (oklch(48% 0.17 28)) on **Red Wash** (oklch(96% 0.03 25)): the check fails. Also the hatched shortfall.

### Named Rules

**The One Voice Rule.** One accent carries every action and link. Green and red never appear outside the roster check, and never alone: each is paired with a word and an icon.

**The Cool Ground Rule.** Neutrals lean blue, never cream or warm grey. Every neutral is tinted from hue 240 to 255.

## Typography

**Display, headline and body font:** Schibsted Grotesk Variable (fallback: ui-sans-serif, system-ui, Segoe UI, sans-serif), self-hosted through `@fontsource-variable/schibsted-grotesk`, weight axis only (400 to 900), Latin and Latin-extended subsets.

**Character:** A newsroom grotesk with a confident, slightly wide stance. Semibold headings with tight tracking read as authoritative without being loud, and the regular weight stays open at reading size.

### Hierarchy

- **Display** (600, clamp(2.125rem, 1.55rem + 1.7vw, 2.875rem), 1.08, -0.025em): the page H1, once per page.
- **Headline** (600, clamp(1.75rem, 1.3rem + 1.4vw, 2.5rem), 1.12, -0.02em): section H2, held to about 26 characters per line.
- **Title** (600, 1.1875rem, 1.3): feature titles, privacy clauses, the check title.
- **Lead** (400, 1.1875rem, 1.65, max 40rem): the paragraph under a section heading.
- **Body** (400, 1.0625rem, 1.65): reading text, 65 to 75 characters per line.
- **Label** (600, 0.875rem, slate meta, sentence case): the section label in the margin rail.
- **Control** (600, 0.9375rem): buttons, nav links and the slider label.
- **Note, chart and axis** (0.8125rem, 0.75rem semibold, 0.6875rem): inside the roster check only, for its sub-title, record and disclaimer, its bar and day labels, and its hour axis.

Display, headline, title and lead are Tailwind tokens in `src/index.css` (`text-display`, `text-headline`, `text-title`, `text-lead`); every H1 and section H2 uses them rather than a copied clamp.

### Named Rules

**The Quiet Figures Rule.** Tabular figures are for columns of numerals only (the privacy clause numbers). Times and limit figures stay proportional, because this face's tabular colon and digit 1 are too wide in running text.

**The No Second Face Rule.** One family carries the whole site. Hierarchy comes from size, weight and the rules between rows.

## Layout

A 1200px container with 20, 32 and 40px gutters. Each section is a hairline rule, then a two-column grid: a label rail and a content column (12rem rail and 2.5rem gap from 1024px, 9rem and 2rem from 768px). Inside the content column, the order is heading, lead, then a ruled list or a two-column definition list. Section padding steps 56, 80 and 96px. The hero is a 5:7 split on large screens, statement left and the working check right, and stacks on small ones with the check below the action.

Below 768px there is no rail: the label is visually hidden and becomes the section's accessible name (aria-labelledby), so no label ever sits over a heading. Below 1024px the header becomes a lockup over a four-link row, with the action at the right of the lockup from 768px. Below 768px the header action is hidden and a fixed bottom action bar carries it; the bar shows only while no other copy of the action, and not the roster check, is on screen. Below 768px the page also keeps 5.5rem of scroll padding at the foot, so a focused link or question scrolls clear of the bar instead of sitting under it. Section bands alternate ground, band, ground, band and end in the deep footer. The 404 ends in the same deep band, carrying only the footer's link row (Early access, Privacy, Feedback).

## Elevation & Depth

Flat. There are no shadows and no blur anywhere. Depth is one step of tone (ground to bright panel) plus a 1px border, and the closing band is the only dark region.

### Named Rules

**The Flat Rule.** Surfaces do not lift. If something needs separating, give it a hairline or a tone step, never a shadow.

## Shapes

Quiet geometry. Buttons, notes and the verdict chip take a 4px radius, the roster check panel 6px, bars and the dashed rest window 3px, the slider thumb is the only circle. Rules are 1px; the focus ring is 2px with a 3px offset. Hatching (a 135 degree ruled fill in refused red) marks hours the next shift would take from the required rest.

## Components

### Buttons

- **Shape:** 4px radius, 48px minimum height, 12px by 20px padding, 15px semibold text.
- **Primary:** Petrol Blue fill with white text; Deep Petrol on hover. One per view; the fixed bar on small screens appears only when no other primary button is in view.
- **Outline:** bright panel fill, strong hairline border, ink text; the hairline darkens and the fill drops to the band tone on hover.
- **Inverse:** Deep Text fill with Deep Ink text, used only on the footer band.
- **Focus:** the global 2px Petrol Blue outline, 3px offset; Deep Text on the dark footer.

### Navigation

- A white header over a 1px hairline: the M mark and wordmark with its descriptor on the left, four text links in slate text and the action on the right. Links underline on hover; the link for the current page is ink and underlined in Petrol Blue (and marked aria-current). Below 1024px the four links form a row beneath the lockup, 44px tall each.
- A skip link, "Skip to content", is the first stop on every page, the 404 included. It stays out of sight until focused, then shows as a primary button at the top left and lands on `main`.
- Every copy of the action takes its visible words as its accessible name. A fuller name is set only when it contains both the visible label and the header's shorter one ("Register interest in Minishift"), so a voice-control user can say what they see.

### Roster check (signature component)

- A bright panel with a 1px strong border. Header: title and "Solver check · illustration" at left, the verdict chip at right. Figure: a 32-hour plot from Tuesday noon, shifts as petrol bars, the 10-hour rest window as a dashed outline, rest taken as a green bar, the shortfall as a red hatched block, a dimension line labelled with the hours needed, and 4-hourly axis ticks. In-bar times appear only when the figure is 520px or wider; a text record under the slider carries the same numbers on every width.
- A native range input moves Wednesday's start in half-hour steps. The track fills to the thumb in Petrol Blue and the thumb is a 22px ring. Keyboard arrows work and the input announces its time and rest as its value text.
- Three limit rows with an icon each, then a status result in a bordered wash (red when refused, green when proposed), then the disclaimer line.
- Motion: the red hatch wipes in from the left over 240ms when a refusal appears. No other animation.

### Limit list and ruled lists

- Definition rows between hairlines: the figure in Petrol Blue at 30px semibold, the name in 16px semibold, the detail in slate text. Feature and privacy lists use the same rows without the figure column. The rows run as three columns from 1024px; between 640 and 1023px the detail folds under the name (the privacy body under its title, the feature description under its title), and below 640px everything stacks, except that a privacy clause keeps its number beside its title (clause 01 refers to "section 05"). The privacy list carries `role="list"`, because Safari drops list semantics from an unstyled list.

### Scope note and panels

- A bright panel with a 1px strong border and 4px radius for the scope disclaimer, the included list and the availability note. Never nested, never shadowed.

### Questions

- Native details rows between strong hairlines. The question is 18px semibold with a drawn plus that turns to a minus when open. The two answers about what the product does not do start open.

## Do's and Don'ts

### Do:

- **Do** keep every limit and every "not legal or award interpretation" line visible: the scope note is set at body size in its own panel, and the check's disclaimer sits directly under the result.
- **Do** pair every state colour with a word and an icon.
- **Do** use one accent for every action, and the same label rail and ruled rows for every new section.
- **Do** keep numbers that sit in running text proportional and reserve tabular figures for aligned columns.
- **Do** theme the parts the browser draws: selection, caret, scrollbar, range input, focus ring.

### Don't:

- **Don't** add shadows, gradients as decoration, glass or blur.
- **Don't** put coloured side stripes on notes, or bordered panels inside bordered panels.
- **Don't** use a second typeface, uppercase tracked labels, or an accent-coloured kicker.
- **Don't** introduce prices, plans, testimonials, logos or customer numbers.
- **Don't** set a section label, a status line or any other kicker above a heading. The rail label sits beside its heading from 768px and is visually hidden below that; the 404 page's "404" line sits under its action.
