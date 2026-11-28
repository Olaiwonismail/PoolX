---
name: PoolX
description: Merchant vaults quoted like listed counters on a salmon market-data page.
colors:
  paper: "#f3dccb"
  paper-lift: "#f8eadf"
  paper-deep: "#ebcdb8"
  paper-band: "#e2bea6"
  rule: "#cda288"
  rule-strong: "#a97c62"
  ink: "#1c1714"
  ink-hover: "#352b25"
  ink-2: "#4a3a31"
  ink-3: "#6b5246"
  idle: "#c69a7d"
  bond: "#1c1714"
  out: "#4636b0"
  out-wash: "#d6c8e3"
  out-ink: "#241a66"
  up: "#0b6847"
  up-wash: "#d3dcc3"
  down: "#ad2219"
  down-hover: "#8e1a12"
  down-wash: "#f5d3c6"
  down-ink: "#5e120c"
  due: "#8a4f00"
  due-wash: "#f5dcb8"
  due-ink: "#4a2a00"
typography:
  display:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "46px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "34px"
    fontWeight: 780
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline-page:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "30px"
    fontWeight: 750
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "18px"
    fontWeight: 750
    lineHeight: 1.5
    letterSpacing: "-0.02em"
  section-head:
    fontFamily: "Archivo Narrow, Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 750
    lineHeight: 1.5
    letterSpacing: "0.06em"
  column-head:
    fontFamily: "Archivo Narrow, Archivo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "0.06em"
  body:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  lede:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  figure:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.5
    fontFeature: "tnum"
  amount:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "17px"
    fontWeight: 550
    fontFeature: "tnum"
  button:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 600
  label:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 650
    letterSpacing: "0.05em"
  caption:
    fontFamily: "Archivo, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  tape: "3px"
  chip: "4px"
  radius: "6px"
  radius-lg: "12px"
  pill: "999px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "48px"
  s8: "72px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-lift}"
    typography: "{typography.button}"
    rounded: "{rounded.radius}"
    padding: "0 16px"
    height: "38px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  button-primary-disabled:
    backgroundColor: "{colors.paper-band}"
    textColor: "{colors.ink-3}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.radius}"
    padding: "0 16px"
    height: "38px"
  button-ghost-hover:
    backgroundColor: "{colors.paper-deep}"
  button-danger:
    backgroundColor: "{colors.down}"
    textColor: "{colors.paper-lift}"
    typography: "{typography.button}"
    rounded: "{rounded.radius}"
    padding: "0 16px"
    height: "38px"
  button-danger-hover:
    backgroundColor: "{colors.down-hover}"
  button-small:
    padding: "0 12px"
    height: "32px"
  input-amount:
    backgroundColor: "{colors.paper-lift}"
    textColor: "{colors.ink}"
    typography: "{typography.amount}"
    rounded: "{rounded.radius}"
    padding: "0 12px"
    height: "44px"
  tag-open:
    backgroundColor: "{colors.up-wash}"
    textColor: "{colors.up}"
    rounded: "{rounded.pill}"
    padding: "2px 10px 2px 8px"
  tag-out:
    backgroundColor: "{colors.out-wash}"
    textColor: "{colors.out}"
    rounded: "{rounded.pill}"
    padding: "2px 10px 2px 8px"
  tag-due:
    backgroundColor: "{colors.due-wash}"
    textColor: "{colors.due}"
    rounded: "{rounded.pill}"
    padding: "2px 10px 2px 8px"
  tag-down:
    backgroundColor: "{colors.down-wash}"
    textColor: "{colors.down}"
    rounded: "{rounded.pill}"
    padding: "2px 10px 2px 8px"
  tag-muted:
    backgroundColor: "{colors.paper-deep}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    padding: "2px 10px 2px 8px"
  tier-badge:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "1px 6px"
  topbar:
    backgroundColor: "{colors.paper-band}"
    textColor: "{colors.ink}"
    height: "60px"
  quote-table-head:
    backgroundColor: "{colors.paper-band}"
    textColor: "{colors.ink-2}"
    typography: "{typography.column-head}"
    padding: "8px 12px"
  quote-table-row:
    textColor: "{colors.ink}"
    padding: "14px 12px"
  quote-table-row-hover:
    backgroundColor: "{colors.paper-deep}"
  panel:
    backgroundColor: "{colors.paper-lift}"
    rounded: "{rounded.radius-lg}"
    padding: "24px"
  note:
    backgroundColor: "{colors.paper-deep}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.radius}"
    padding: "10px 12px"
  alert-down:
    backgroundColor: "{colors.down-wash}"
    textColor: "{colors.down-ink}"
    rounded: "{rounded.radius-lg}"
    padding: "16px 24px"
  alert-due:
    backgroundColor: "{colors.due-wash}"
    textColor: "{colors.due-ink}"
    rounded: "{rounded.radius-lg}"
    padding: "16px 24px"
  alert-out:
    backgroundColor: "{colors.out-wash}"
    textColor: "{colors.out-ink}"
    rounded: "{rounded.radius-lg}"
    padding: "16px 24px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.radius-lg}"
    padding: "14px 16px"
  capital-tape:
    backgroundColor: "{colors.paper-lift}"
    rounded: "{rounded.tape}"
    height: "14px"
  capital-tape-big:
    height: "34px"
  capacity-meter:
    backgroundColor: "{colors.paper-lift}"
    rounded: "{rounded.chip}"
    height: "40px"
---

# Design System: PoolX

## Overview

**Creative North Star: "The Salmon Quote Sheet"**

PoolX is drawn as a market-data page from a pink business daily. Every merchant vault is a listed counter: a name, a tier, a share price with its change since start, the pool size, a ruled bar showing where the money sits, the track record and a status, all on one row. The whole shell lives on one salmon newsprint ramp, from the lifted paper of a panel to the deeper band of a table head, and ink does the rest: text, buttons, rules and the locked bond. There is no white surface and no grey anywhere.

The page is dense in the way a quotes page is dense: tabular figures, right-aligned numbers, hairline rules between rows, thicker ink rules opening each block. Colour is never decoration. Green means gain or on time, red means loss or overdue, amber means due soon or late, and one indigo means money that is out with a merchant right now. Because the colours each do one job, a backer can read a row without a legend once they have read one.

The build refuses two pictures named in its direction: the neon-on-black DeFi dashboard and the white, purple-card savings app. On phones the quote table breaks into one full-width block per vault, and the navigation drops to a bottom band on the same paper.

**Key Characteristics:**
- One salmon tonal ramp owns every surface; ink (#1c1714) is the only dark.
- Archivo at normal width for UI, Archivo Narrow in tracked caps for column heads and section titles.
- Tabular figures everywhere, set on the root.
- Ruled, flat paper: 2px ink rules open blocks, 1px salmon rules separate rows, no card shadows.
- Indigo is reserved for money out with a merchant and nothing else.
- Signature: the capital tape (idle | out | bond) and the share-price step chart with repay and default ticks.

## Colors

A warm salmon-newsprint ramp with a single near-black ink, plus four signal hues that each carry one meaning.

### Primary
- **Press Ink** (#1c1714): body text, headings, primary and wallet buttons, the 2px block rules, focus outline, the chart line, and the bond block in the capital tape. Hover on a solid button darkens toward **Pressed Ink** (#352b25) only as a state.

### Secondary
- **Merchant Indigo** (#4636b0): the "out with merchant" segment of the capital tape, the drawn fill and draw preview hatching of the merchant's capacity meter, the "Out" status tag and open-draw result tag. Its wash (#d6c8e3) backs the tag and alert; its deep tone (#241a66) sets the alert text.

### Tertiary
- **Market Green** (#0b6847): price rises, on-time counts, profit to backers, "Open for deposits", "Repaid on time" ticks. Wash #d3dcc3 behind tags.
- **Loss Red** (#ad2219): price falls, overdue, defaulted, liquidated, defaults and losses, field errors, and the danger button (hover #8e1a12). Wash #f5d3c6 behind tags and alerts; deep text #5e120c inside alerts.
- **Due Amber** (#8a4f00): a draw due soon and cycles repaid late. Wash #f5dcb8; deep text #4a2a00 inside alerts.

### Neutral
- **Market-Page Salmon** (#f3dccb): the page ground and the root background.
- **Lifted Newsprint** (#f8eadf): panels, inputs, the empty capital tape and capacity meter, and text on ink buttons.
- **Folded Salmon** (#ebcdb8): row hover, ghost-button hover, notes, the Max chip, muted tags, chart area fill, skeleton base.
- **Header Band** (#e2bea6): the top bar, mobile bottom nav, table column heads, disabled buttons.
- **Hairline Rule** (#cda288): row dividers, panel borders, chart gridlines, footer rule.
- **Column Rule** (#a97c62): table head underline, input and ghost-button borders, tier and Devnet outlines, empty-state dashed border.
- **Byline Brown** (#4a3a31): secondary text, ledes, inactive nav, field labels.
- **Footnote Umber** (#6b5246): hints, meta, units, chart axis text, inactive tabs.
- **Idle Tan** (#c69a7d): the idle, withdrawable segment of the capital tape.
- **Bond** (#1c1714): the locked bond block, deliberately the same as Press Ink.

### Named Rules
**The Indigo Reservation Rule.** Merchant Indigo marks money that is out with a merchant and nothing else: not links, not focus, not selection, not pending states, not brand.

**The One Paper Rule.** Every surface comes from the salmon ramp (#f8eadf to #e2bea6). No white, no grey, no second background family.

**The One Meaning Rule.** Green, red and amber are market signals. Each always means the same thing on every screen, and none is used for emphasis or decoration.

## Typography

**Display Font:** Archivo (with system-ui, -apple-system, Segoe UI, Roboto, sans-serif), self-hosted variable 100–900
**Body Font:** Archivo
**Label Font:** Archivo Narrow (with Archivo, system-ui), self-hosted 400–700

**Character:** A sturdy grotesque at normal width carries the UI and the big figures; its narrow cut, in tracked capitals, plays the newspaper's column heads. The variable axis is used in between steps (550, 650, 750, 780) to tune weight rather than jump it.

### Hierarchy
- **Display** (700, 46px, 1, -0.03em): the quoted share price on a vault and on the merchant desk, followed by a 14px "USDC / share" unit. 40px under 760px.
- **Headline** (780, 34px, 1.05, -0.02em): the vault or desk name. 28px under 760px.
- **Headline, page** (750, 30px, 1.1, -0.02em): page titles such as "Vaults". 26px under 760px.
- **Title** (750, 18px): panel headings ("Risk, plainly"). Empty-state headings run 20px.
- **Section head** (Archivo Narrow 750, 15px, 0.06em, uppercase): section titles over a 1px ink rule, with an optional sentence-case aside in 13px Footnote Umber.
- **Column head** (Archivo Narrow 700, 13px, 0.06em, uppercase): quote and history table heads.
- **Body** (400, 15px, 1.5): running text. Ledes run 16px at a 62ch maximum.
- **Figure** (700, 16px): table share prices; track-record facts run 18px 700.
- **Amount** (550, 17px): typed amounts in fields.
- **Button** (600, 14px; 13px small).
- **Label** (650, 12px, 0.05em, uppercase): field labels; the Max chip (700, 12px) and Devnet tag (600, 11.5px, 0.06em) share the treatment.
- **Caption** (12.5–13px): tag text (650), tape and chart legends, hints, meta lines.

### Named Rules
**The Column Head Rule.** Archivo Narrow appears only in uppercase, tracked 0.06em, on table column heads and section titles. It is never used for body, buttons or figures.

**The Tabular Figures Rule.** Numbers are set with tabular figures (set on the root) and right-aligned in tables, so every price, pool and count lines up down the column.

## Layout

A single centred column, max 1240px with a 24px gutter (16px under 760px). Page padding is 32px top, 72px bottom. Spacing comes from an eight-step scale (4, 8, 12, 16, 24, 32, 48, 72px); sections sit 32px apart and panels stack 16px apart.

The board is a full-width quote table with 14px by 12px cells, all numbers right-aligned and the name column left-aligned. The vault page is a two-column grid, main column plus a 380px aside with the deposit panel and one merchant panel, gap 32px. The merchant desk and its forms (register, open vault, draw or repay, bond) sit in one 600px column: the task in hand, nothing beside it.

### Named Rules
**The One Job Rule.** Every element answers "what does this do for the task on this screen?" The board's job is choosing a vault: name, exchange, share price, pool, record, status, and nothing more. The vault page's job is deciding and depositing. The desk's job is the next merchant action. Anything else moves to the page whose job it serves, or behind a disclosure.

**The Disclosure Rule.** Secondary detail (draw history, the merchant's country, tenure and wallet, the bond top-up form) sits behind a quiet text toggle: 14px 650 ink with a drawn chevron that turns on open. Alerts appear only when someone can act on them (overdue, liquidatable); states that are merely true live in the status tag.

Breakpoints: at 960px the vault grid collapses to one column and the aside moves above the history, so deposit follows the quote; track-record facts go from four to two columns. At 760px the top bar drops to 56px, the navigation moves to a fixed 56px bottom band, the wallet balance and faucet hide, and each quote-table row becomes one block: name and price on the first line, pool and record on the second, the status full width beneath. Page bottom padding grows to 110px to clear the bottom nav.

## Elevation & Depth

The system is flat and ruled. Depth comes from tone (Lifted Newsprint panels on Market-Page Salmon, Header Band heads) and from rules: a 2px ink rule under the top bar, over the summary strip and under the vault head; 1px salmon rules between rows. Shadows appear only on things that float above the page.

### Shadow Vocabulary
- **Toast lift** (`box-shadow: 0 10px 30px -10px rgb(28 23 20 / 0.6)`): transaction toasts.
- **Modal lift** (`box-shadow: 0 20px 60px -20px rgb(28 23 20 / 0.5)`): the wallet-adapter modal, re-dressed in paper.
- **Input focus halo** (`box-shadow: 0 0 0 3px rgb(28 23 20 / 0.16)`): amount field focus, with the border turning ink.

### Named Rules
**The Flat Paper Rule.** Panels, tables and cards never cast shadows. If something needs to stand out on the page, give it a deeper tone or an ink rule.

## Shapes

Corners are small and practical: 6px on buttons, inputs and notes; 12px on panels, alerts, toasts and empty states; 4px on the tier badge, Max chip and capacity meter; 3px on the capital tape. Status tags and the Devnet tag are full pills with a 7px dot in the text colour. Borders are 1px (Column Rule on controls, Hairline Rule on panels), with ink borders reserved for the tape outline and the 1.5px capacity meter. Empty states use a 1px dashed Column Rule border; the meter's idle cap is a 2px dashed ink line. The logo mark is a 7px-rounded ink square with three rising bars.

## Components

### Buttons
Solid, inked and plain.
- **Shape:** gently rounded (6px), 38px tall, 16px side padding; small size 32px with 12px padding and 13px text.
- **Primary:** Press Ink fill and border, Lifted Newsprint text, 14px 600.
- **Hover / Active:** fill darkens to Pressed Ink; active nudges down 1px. 160ms on cubic-bezier(0.16, 1, 0.3, 1).
- **Ghost:** transparent with a Column Rule border and ink text; hover fills Folded Salmon. Used for "Get test USDC" and secondary routes.
- **Danger:** Loss Red fill, used for "Liquidate bond to backers"; hover #8e1a12.
- **Disabled:** Header Band fill and border, Footnote Umber text, not-allowed cursor.

### Chips
- **Status tag:** pill, 12.5px 650, a 7px dot in currentColor, signal colour on its wash: open (green), out with merchant (indigo), due soon (amber), overdue / defaulted / liquidated (red), frozen (Folded Salmon with Byline Brown).
- **Tier badge:** 12px 700, 1px Column Rule outline, 4px radius ("T2" in tables, "Tier 2" on headers).

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** Lifted Newsprint.
- **Shadow Strategy:** none (see The Flat Paper Rule).
- **Border:** 1px Hairline Rule.
- **Internal Padding:** 24px.
- **Notes** inside panels sit on Folded Salmon, 6px radius, 10px by 12px, 13px Byline Brown.
- **Alerts** run full width under the vault head: 1px signal border, wash fill, deep signal text, 12px radius, a 16px bold first line.

### Inputs / Fields
- **Style:** 44px row on Lifted Newsprint, 1px Column Rule border, 6px radius; 17px 550 ink amount, "USDC" unit in Footnote Umber, an uppercase Max chip on Folded Salmon.
- **Focus:** border turns ink with a 3px ink halo at 16% opacity.
- **Error:** hint below turns Loss Red at 550 weight; the input carries aria-invalid.
- **Label:** 12px 650 uppercase Byline Brown above the field, 6px gap.

### Navigation
- **Top bar:** sticky, Header Band ground, 2px ink rule beneath, 60px tall. Wordmark (logo plus "PoolX", 19px 800), then Vaults / Portfolio / Merchant desk tabs at 550 in Byline Brown, then Devnet pill, wallet balance, Get test USDC and the wallet button on the right.
- **Active tab:** ink text at 700 with a 3px ink underline flush with the bar's bottom.
- **In-panel tabs:** Deposit / Withdraw, 600, Footnote Umber when inactive, ink with a 3px ink underline when selected, over a 1px rule.
- **Mobile:** tabs move to a fixed bottom band on Header Band with a 2px ink rule on top; the active tab fills Market-Page Salmon and gains a 3px ink rule across its top.

### Quote Table
The board's core. Column heads on Header Band in Archivo Narrow caps with sort arrows; rows separated by 1px Hairline Rules, hover Folded Salmon, whole row clickable to its vault. Cells: bold vault name over the merchant's exchange with a green check when verified; share price at 16px 700 with a signed change in green or red (omitted when unchanged); pool; record ("3 of 3 on time", or the default count in red); a short status tag ("Open", "Out · due 6d", "Overdue", "Liquidatable", "Defaulted").

### Capital Tape (signature)
One ruled bar shows where every dollar sits. A 1px ink-outlined, 3px-rounded pool holds Idle Tan and Merchant Indigo segments sized by amount; beside it, separated by a 6px gap, a solid ink block for the locked bond (6–40% of the width, minimum 10px). 34px on the vault page, where a legend adds the dollar figures and a lock icon for the bond. The board leaves it out (the status tag says whether money is out), and the desk shows the capacity meter instead. Segments ease over 600ms.

### Share-Price Step Chart (signature)
An SVG step line in 2px ink over a Folded Salmon area, one step per closed draw, cycles spaced evenly rather than by time. Three Hairline gridlines with Footnote Umber labels and a dashed line at 1.0000. Each closed draw gets a vertical tick and a 4.5px dot in green (repaid on time), amber (repaid late) or red (liquidated), ringed in Lifted Newsprint, numbered by cycle along the axis.

### Capacity Meter (merchant desk)
A 40px bar with a 1.5px ink border and 4px radius on Lifted Newsprint. The drawn amount fills in Merchant Indigo; the amount being typed previews as 45° indigo hatching, turning red hatching when it exceeds what is available; a 2px dashed ink line marks where idle backer funds stop if they are below the credit limit. A 12.5px scale beneath reads from $0 to the limit and tier multiple.

### Toasts
Ink cards (12px radius, 14px by 16px) on the bottom right, rising in over 260ms, with a 9px status dot and an Explorer link in paper. Above the bottom nav on phones.

## Do's and Don'ts

### Do:
- **Do** build every surface from the salmon ramp: Market-Page Salmon (#f3dccb) ground, Lifted Newsprint (#f8eadf) panels and inputs, Folded Salmon (#ebcdb8) hover and notes, Header Band (#e2bea6) bars and table heads.
- **Do** open a major block with a 2px ink rule and separate rows with 1px Hairline Rules (#cda288).
- **Do** use Merchant Indigo (#4636b0) for money out with a merchant, wherever that money is shown: tape, meter, tag.
- **Do** set every number in tabular figures and right-align numeric table columns.
- **Do** set column heads and section titles in Archivo Narrow, uppercase, 0.06em tracking.
- **Do** show where the money is with the capital tape (idle | out | bond) on the vault page.
- **Do** cut or disclose anything that doesn't serve the screen's task (see The One Job Rule).
- **Do** keep the bond in ink, apart from the pool, with a lock in its legend.
- **Do** ease state changes on cubic-bezier(0.16, 1, 0.3, 1) and honour reduced motion.

### Don't:
- **Don't** use Merchant Indigo for links, focus, selection, pending states, brand or decoration.
- **Don't** introduce white, grey or any second background family.
- **Don't** drift toward a neon-on-black DeFi dashboard or a white, purple-card savings app.
- **Don't** put shadows on panels, tables or cards; shadows are for toasts and the wallet modal only.
- **Don't** use green, red or amber for anything but gain or on time, loss or overdue, and due soon or late.
- **Don't** use Archivo Narrow for body text, buttons or figures.
- **Don't** let the top bar become an ink masthead; it stays on Header Band with an ink rule beneath.
