# UI rework: thumb bar, card row, a diary that moves, a results screen

## Intent

The game looks right but plays a little stiffly. On phones the menus sit at the top, out of
thumb reach, and the four planets are spread across a map whose labels overlap, above half a
screen of empty stars. The diary, the dramatic part, is a small box at the top of an empty page.
On phones the reveal is one long scroll: the crew poll is a table with names cut short, and SHARE
sits where a player who has finished reading never looks. This rework keeps the late-90s console
look and makes each screen use its space for the thing that matters: choosing, then living the
year, then seeing how it went and sharing it.

## Goals

- Phones: the main menus sit in a bar at the bottom, in thumb reach.
- One shared piece, a **row of four planet cards**, picks the planet on the choose screen and
  compares the four fates on the reveal, so the two screens look and work alike.
- A planet's full facts are always open under the cards, never behind a tap.
- The diary feels like time passing: a day counter, a year track, earlier entries building up,
  and a planet that reacts to what is happening.
- On the reveal, SHARE and the countdown are in the first panel, next to YOU DIED.
- Works at 412 × 915 with no sideways scrolling, and on desktop at 1280 × 800 and wider.

## Non-goals

- No change to what any planet, fate, stat or diary line is. The same seed gives the same day.
- No change to Records, Help pages, the Codex, the share card image or the crew poll's data.
- No new sounds beyond the tally's tick (below).

## Anti-goals

- **Hiding information to save space.** The user turned down a brochure docked behind a tap
  (round 1, A): the facts stay open.
- **Splitting related things apart.** The user turned down pinning SHARE above the thumb bar
  (round 3, H2): SHARE stays with the outcome it shares.
- **Juice that adds friction or delay.** Turned down: a blinking menu cursor, hold to land, screen
  wipes (round 1, E1–E3).
- **A big planet that is only decoration.** The diary's planet must react to the story or be small.
- **Spoilers.** Before the pick, cards show nothing the brochure doesn't. In the diary the planet
  reacts only to the entry on screen, never to what comes later.
- Press Start text under 10px, taps under 44px, sideways scrolling at 412px.

## Approaches

The design came from five rounds of mockup pages (round 4 was the agreed whole, round 5 the
trimmed phone reveal). The pages were deleted after the build; the user's notes are quoted per
part below, and `2026-12-22-ui-rework-decisions.md` records the builder's calls.

1. **Shell:** a thumb bar on phones (chosen, round 1).
2. **Choose:**
   - A: big map with a docked brochure (turned down: facts behind a tap).
   - B: four big save-slot cards (turned down: too big on a phone).
   - F: **a row of four small cards plus the full brochure** (chosen, rounds 2 and 4).
3. **Diary:**
   - C: a cutscene with a big planet and an RPG text box (liked, but the planet wasted space).
   - G: **a smaller planet that reacts, a day counter, stacked earlier entries** (chosen, round 2).
4. **Reveal:**
   - D: a banner with four comparison cards (liked, but SHARE was at the bottom).
   - H1, H2, H3 (round 3): the user picked **H3's fate stamp with H1's four stat boxes**.

## Design

### 1. The shell

**Phones (720px and under):**

- **Top line**, one row about 48px tall: `POCKET PLANETS` (13px), `DAY #7` under it, and the
  `DAILY | ENDLESS` toggle at the right. The Install button, FX and sound leave the top.
- **Thumb bar** at the bottom of the screen, four equal buttons at least 62px tall, each an icon
  over a label:
  - **PLANETS**: a 12 × 12 pixel **planet with a ring** (the user asked for this icon). It goes
    back to today's screen: the choose screen, the diary or the reveal.
  - **RECORDS**: the Records dialog, as today.
  - **HELP**: the Help pages, plus a new last page, **About**, holding the footer's credits
    (inspiration, fonts, version). *(My call: the footer is gone on phones.)*
  - **OPTIONS**: a small panel above the bar with `CRT FUZZ (FX) ON | OFF`, `SOUND ON | OFF`, and
    `INSTALL APP` when the browser offers it.
  - The open screen's button is gold (`aria-pressed`), like the other toggles.
- The thumb bar respects the phone's bottom safe area (`env(safe-area-inset-bottom)`).

**Desktop:** the header stays a top bar: title and day, then `HELP`, `RECORDS`,
`DAILY | ENDLESS`, and one `OPTIONS` button that opens the same panel. FX, sound and Install move
into that panel. The footer stays.

### 2. The status strip (pick screen only)

- It shows the surveyor, traits, modifier and stats, as today.
- On the diary and the reveal it is gone: the diary has its day counter, and the reveal has its
  stat boxes (section 5). *(My call.)*
- **Phone traits:** the user found today's layout "a little weird", with two chips on one row and
  one wrapped under them. The fix is the portrait and `NAME · CLASS` on one row, then the traits
  as **a row of equal-width chips across the strip's full width**, three to a row. A long trait
  name wraps inside its chip, and every chip in the row keeps the same height. *(My call: I'll
  screenshot it before building on.)*
- The modifier band and the 14 pips stay.

### 3. Choose (F)

- **Map | List** tabs hang off the strip's bottom edge, as today, remembered in `pickView`.
- **The card row:** four cards in one row. Each shows the numeral, the planet (drawn small, still
  turnable), and the **name**. The user asked for names rather than temperatures.
  - On phones the name is in VT323 (about 18px) and may wrap to two lines. On desktop it is Press
    Start 10px, uppercase.
  - The selected card has the gold bevel and a small ▼ under it, pointing at the brochure.
  - A rare world's card gets its gold sparkles.
  - Keys `1`–`4` and the arrows choose a card, as now.
- **The brochure** sits under the row, always open: numeral and name, PIP's stars and comment,
  `LIVE HERE` (gold) at the top right, the stats, then every fact. It is the existing card
  (`planetDetail` and `pipBlock` in `js/ui/detail.js`), not a new drawing.
- **List view:** the card row and brochure replace today's carousel and its I–IV tabs (phones),
  and today's 2 × 2 grid (desktop). *(My call: one look at every width.)*
- **Map view:** the solar map, then the same card row and brochure under it. The phone's map
  sheet goes. The map's planet labels become numeral plates only (`I`, `II`, ...), so they never
  overlap. Tapping a planet or its plate selects it in the row.
- **Desktop:** the row runs across the top with large planets. The brochure is below it in two
  columns: the facts on the left, and PIP, the stats and LIVE HERE on the right.

### 4. Diary (G)

- **Top of the stage:** `II · NYNRYTH · YOUR YEAR` and `SKIP ▶▶`.
- **Planet:** small, about 150px on phones, beside a big day counter (`DAY` / `120` / `OF 365`).
  - It turns a little further with each entry, so time visibly passes.
  - It **reacts to the entry on screen** (below).
- **Year track:** a bar from day 1 to 365, with a tick per entry. Ticks fill gold as they are
  read, and a ▼ marks the current day. Ticks for unread entries are drawn but not filled.
  - *Spoiler check:* the tick positions show the days of entries still to come, and the last
    tick shows the day of the last entry, which is the death day when you die. That gives the
    ending away.
  - **Decided:** draw a tick only once its entry has been read. The track shows how far you have
    come, never how far there is to go. *(My call.)*
- **Earlier entries** stack above the text box, newest at the bottom; older ones fade. On phones
  they scroll inside their space if there are many.
- **Text box:** a `DAY 120 · ENTRY 4` name tag, the typewriter text, and a bobbing ▼ when the
  entry has finished typing. Tap anywhere on the stage, or press Space or Enter:
  - the first tap finishes the typing;
  - the next goes to the next entry.
  - The end ▶ goes to the reveal, as today.
- **Desktop:** the planet and day counter on the left; the track across the top; the earlier
  entries as a journal and the text box on the right.

**How the planet reacts.** Each entry gets a mood from what it is about. The moods: `heat` (red
tint), `cold` (pale), `dark` (the stage darkens), `glow` (bright, with a few blinking sparks),
`quake` (the planet shakes), and none (it just turns).

- **Today a log entry has only `day`, `text` and `tone`.** For the mood, an entry also needs the
  id of the fragment it came from, so the UI can look up that fragment's kinds and tags. For
  example, `heat` and `volcanic` give `heat`, `quake` gives `quake`, and `ice` and `cold` give
  `cold`.
  - Adding that id must not change a single word of any entry, or any fate. A test generates a
    run of days and checks the logs match the current ones, apart from the new field.
  - Album snapshots stored before this change have no ids. Their diaries show no mood.
- The mood table lives in one place in `js/ui/`. Kinds or tags with no entry in it give no mood.
- The arrival entry (day 1) uses the world's kinds.
- The final entry (`alive` / `dead`) gets no mood of its own, so nothing reacts before the line
  is read. *(My call.)*
- With FX off, or with reduced motion, moods are still frames: the tint shows, but nothing
  shakes, blinks or turns.

### 5. Reveal (H)

**The outcome panel** comes first.

- **Phones:**
  - a 72px pixel **skull** (red) or **tick** (green), with `YOU DIED` / `YOU SURVIVED` beside it;
  - `DAY 212 · NYNRYTH`;
  - the death or survival line, `Killed by the sky.`;
  - the luck line in PIP blue, then the modifier strip as today;
  - two equal boxes: **SHARE** (gold) and `NEXT PLANETS` with its countdown;
  - four stat boxes: `PLAYED`, `SURVIVED`, `STREAK`, `BEST`, with the 14 pips under them.
    *(Builder's call where the pips sit exactly.)*
- **Desktop:** the skull and its lines on the left, then SHARE and the countdown. The user asked
  for the four stat boxes **on a line under SHARE and the countdown**, not beside them.
- **Endless:**
  - `NEXT PLANETS ▶` takes SHARE's place, and `RUN ENDS IN` takes the countdown's.
  - The stat boxes are endless's: `PLAYED`, `SURVIVED`, `%`, `BEST RUN`.
- **Tally roll-up** (round 1, E4: yes): when the reveal opens animated, the stat boxes count up
  from what they showed before the pick to the new values, over about one second. Each step
  plays a quiet 11 kHz tick. If the streak (or best run) went up, its box flashes gold once.
  - Coming back to the reveal later (a reload, a mode switch), the boxes are still.
  - With FX off, or with reduced motion, there is no count, tick or flash.

**The card row** follows: the same four cards as the choose screen.

- Under each name: `☠ DIED` / `✓ LIVED`, and in daily mode the crew poll as a bar with its
  percentage. Your pick's bar is gold and marked with the pixel flag (`px-flag`). The mockups'
  `YOU` tag was a stand-in.
- The poll's loading and failed states show in the bar's place. A failed poll says the in-world
  line, as today.
- There is no "BAR = CREW POLL" note: the user found it unnecessary. Help explains the poll.
- In endless there is no poll, so no bar.

**Under the row**, the selected planet in full (`planetDetail`), your pick first.

- The heading reads `YOUR YEAR`, or `IF YOU HAD PICKED THIS: YOU WOULD SURVIVE / DIE`.
- Facts carry their chips (`KILLED YOU`, `SAVED YOU`, `SIGN`, ...) as today.
- **Phones: only how the year ended.** The user found the full year and every fact under the
  cards "bloated" (round 5). Under the heading:
  - the last entry: its day and text, edged red for a death or green for a year lived;
  - the one fact that decided it, with its chip: `KILLED YOU` / `SAVED YOU`, or for the other
    planets `WOULD KILL YOU` / `WOULD SAVE YOU`. The chip sits on its own line with the fact's
    text under it, not beside it (the user's note). This is the deciding line from `fate.explain`.
    *(Builder's call when a year has none.)*
  - two folds in the Records' style (blue ▶ / ▼ beside a label, like `.codex-thread`):
    - `THE YEAR · 8 ENTRIES` opens the whole diary;
    - `THE PLANET · 4 FACTS` opens the stats and every fact, with their chips.
  - Both folds start closed. An open fold stays open when you tap another card, so you can read
    the years one after another. *(My call.)*
  - With both folds closed, the outcome panel, the cards and the ending fit one 412 × 915 screen.
- **Desktop:** two columns, with **facts on the left and the year on the right**, as the user
  asked. The year is **its own scrolling box** when it is taller than the space, so the facts
  stay put while you read it. Its heading counts the entries (`THE YEAR · 8 ENTRIES`).
- The unlock toasts are unchanged.

### Tests

- `tests/ui.test.js` checks that:
  - the thumb bar's four buttons exist on phones and open the right thing;
  - the card row has four cards with names and no temperatures;
  - before the pick, no card shows a fate or poll;
  - on the reveal, SHARE (daily) or NEXT PLANETS (endless) is in the outcome panel;
  - on phones the reveal opens with THE YEAR and THE PLANET closed, and a fold left open stays
    open when another card is chosen;
  - the year track has no tick for an unread entry.
- A fate test checks that adding fragment ids to log entries leaves every entry's text and every
  fate unchanged over a run of seeds.
- A test checks that every mood in the mood table comes from a kind or tag that exists.
- Screenshots at 412 × 915 and 1280 × 800 of choose (list and map), the diary mid-year, the
  reveal (daily, a death and a survival) and the endless reveal, read for overflow, 10px text
  and 44px taps.

## Left to the builder

- Exact sizes and gaps, within the style rules.
- Where the 14 pips sit on the reveal.
- The pixel art for the ringed planet, the skull and the tick (12 × 12, scaled).
- Which kinds and tags map to which mood, past the examples above.
- Whether the four mockup pages move to `.superpowers/brainstorm/` once the build starts.
