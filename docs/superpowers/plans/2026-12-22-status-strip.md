# Status strip Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the stats bar and the pick screen's briefing card with one slim status strip, so the solar map starts near the top of the screen.

**Architecture:** A new DOM module `js/ui/status.js` builds the strip (surveyor, trait chips, modifier tag, stats, one shared detail row). `js/ui/app.js` renders it into the existing `#stats` section on every screen: the full strip on the pick screen, stats only on the diary and reveal. The briefing card (`.intro-card`) and its intro sentence go; Map | List moves to a small bar above the map.

**Tech Stack:** Plain ES modules, `h()` from `js/ui/dom.js`, CSS in `css/style.css`, tests in `tests/ui.test.js` run by `bash scripts/test.sh ui`.

**Spec:** `docs/superpowers/specs/2026-12-22-status-strip-design.md`

## Global Constraints

- Colours only from the `:root` variables (modifier pink `#ff8ad8`); bevelled panels; Press Start text 10px or more; taps 44px on phones.
- 412 × 915 phone: no horizontal overflow. Breakpoint 720px.
- Text as text nodes, never `innerHTML`. Turning portrait only while motion is on (`fx && !reducedMotion`).
- Nothing before the pick gives away a fate: the strip shows only what the briefing showed.
- Built on `main` at the user's request. No push (a push to main deploys).

## Review Focus

- A round with no surveyor (days before surveyors shipped): strip shows only modifier and stats. Test in Task 1.
- A round with no modifier: no tag, no empty detail row. Test in Task 1.
- Opening a trait, then the modifier: only one detail shows, and the trait chip is no longer pressed. Test in Task 1.
- Endless with unlearned traits: chips read `???`, the strip never shows the hidden name. Test in Task 1.
- The phone sheet (`solar.js` `sizeSheet`) measured from `.intro-card`, which no longer exists: it must measure from the strip. Checked by phone screenshot in Task 2.

---

### Task 1: `js/ui/status.js` and a shared detail row for trait chips

**Files:**
- Create: `js/ui/status.js`
- Modify: `js/ui/surveyor.js` (`traitChips`)
- Test: `tests/ui.test.js`

**Interfaces:**
- Produces: `traitChips(traits, { blurb } = {})`: with `blurb` given, the chips write into that element and the box does not contain it; which item is open is `blurb.dataset.open` (`"t0"`, `"t1"`, `"mod"` or absent), so other openers can share it.
- Produces: `statsBlock({ label, nums: [[value, label], ...], pips: (true|false|null)[], pipsLabel, none }) -> HTMLElement` (`.stats-block`: `.nums` of `.num` with `<b>` value and `<span>` label, then `.strip` of `<i>` pips as today).
- Produces: `statusStrip({ who = null, modifier = null, stats, open = false, onFold = () => {} }) -> { el, unmount }`. `who` is `{ v, sub, motion }` (a surveyor snapshot, the endless line or null, the motion test). `modifier` is `{ title, text }`. `el` is a `.status` element holding `.status-who` (portrait, `.sv-name`, `.sv-sub`, trait chips, a `.brief-toggle` ▼ button for phones), `.status-mod` (a button `★ TITLE`), the stats, and `.status-detail` (the shared blurb row, hidden when nothing is open). `open` sets class `open` (the phone fold); the toggle flips it and calls `onFold(open)`.

- [ ] **Step 1: Write failing tests** in `tests/ui.test.js`:
  - `status: strip shows surveyor, chips, modifier and stats`: build with `sv`, sub `'SURVEYOR 1 · 0 YEARS LIVED'`, modifier `{ title: 'Solar Maximum', text: 'Flares double.' }`, stats from `statsBlock`; assert text has `Fern Yeats · Scientist`, the sub line, `Solar Maximum`, a `canvas.portrait`, `.status-detail` hidden; `unmount()` runs.
  - `status: trait and modifier share one detail row`: click chip 0 → detail text `Spots the odd thing.`; click `.status-mod` → detail `Flares double.`, chip 0 `aria-expanded` `false`, mod `aria-expanded` `true`; click mod again → detail hidden.
  - `status: no surveyor, no modifier`: `statusStrip({ stats })` has no `.status-who`, no `.status-mod`; with `who` but no modifier, no `.status-mod`.
  - `status: hidden traits stay hidden`: strip text never includes `Lab Rat` or `Hates weather`.
  - `status: stats block`: `statsBlock({ label: 'Your stats', nums: [[3, 'played'], ['50%', 'survived']], pips: [true, false, null], pipsLabel: 'Last 14 days', none: 'not played' })` has two `.num`, pips with classes `w`, `l`, `''`.
  - The existing `traitChips` test still passes unchanged (no `blurb` option).
- [ ] **Step 2: Run** `bash scripts/test.sh ui`: the new tests FAIL (module missing).
- [ ] **Step 3: Implement** `traitChips`'s `blurb` option and `js/ui/status.js` as in Interfaces. Name and sub come from `surveyorCard`'s look (reuse `mountPortrait`); the portrait turns via `motion`.
- [ ] **Step 4: Run** `bash scripts/test.sh ui`: PASS.

### Task 2: Wire the strip into the game; styles; phone

**Files:**
- Modify: `js/ui/app.js` (`renderPick`, `surveyorStrip`, `renderStats`, `resetScreen`), `js/ui/solar.js` (`sizeSheet` selector), `js/ui/help.js` (Map | List wording), `css/style.css` (remove `.intro-card` / `.brief-*` / `.sv-mod` / old `#stats` rules; add `.status`, `.view-bar`), `docs/DEVELOPMENT.md` (UI section)

**Interfaces:**
- Consumes: `statusStrip`, `statsBlock` from Task 1.

- [ ] **Step 1:** `renderStats` builds a `statsBlock` and puts a `statusStrip` in `#stats`. On the pick screen `renderPick` sets a module-level `pickStatus = { who, modifier }` that `renderStats` uses (cleared by `resetScreen`); the strip's `unmount` goes on `unmounts`. Fold state stays the `briefOpen` setting. The modifier's alert sound logic stays as is.
- [ ] **Step 2:** Remove the intro card and intro sentence. Map | List becomes `h('div', { class: 'view-bar view-toggle' }, ...)` at the top of `#screen`, right-aligned, small, with a 44px tap area on phones. `sizeSheet` measures from `#stats` instead of `.intro-card`. Help's line says "the Map | List switch above the map".
- [ ] **Step 3:** CSS. Desktop: one row: `.status-who` (portrait 40 × 44, name, sub, chips under the name), `.status-mod`, stats pushed right (values Press Start 11px with VT323 labels inline, pips 2 rows of 7 at 10px), `.status-detail` full-width under. Phone: `.status-who` takes the full first row; chips, sub and detail-open state show only when `.open`; row 2 is the modifier tag left and the stats right with labels visually hidden (kept for screen readers). ▼ hidden on desktop.
- [ ] **Step 4:** `bash scripts/test.sh` full suite PASS.
- [ ] **Step 5:** Screenshots read: desktop 1280 × 800 and 1650 × 900 (daily, `debugEndless=1` with welcome closed, `debugModifier`), phone `phone.html` 412 × 915 (closed and opened fold, with a planet's sheet open), and diary/reveal (`debugPick=1`). Overflow 0px.
- [ ] **Step 6:** Update the UI section of `docs/DEVELOPMENT.md`; commit on `main`: "Status strip: stats, surveyor and modifier in one slim strip so the map starts near the top".
