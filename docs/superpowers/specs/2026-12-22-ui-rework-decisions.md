# UI rework: decisions log

Branch `ui-rework`, committed, not pushed. Built from the spec
(`2026-12-22-ui-rework-design.md`) after five mockup rounds. These are the calls the spec left
to the builder, or that came up while building.

## Decisions

1. **Prev and Next stay in the diary.** The mockups leaned on tap-anywhere to read on, but
   going back an entry needs a button, and Next is the clearest thing to press on a phone. They
   sit under the text box.
2. **Desktop Map view: the map left, the cards and brochure right.** The map has no panel of
   its own any more, so the cards and brochure take the panel's old place. On phones the map
   sits above the cards.
3. **The brochure card has no big planet picture.** The card above it already shows the planet,
   so a second picture would repeat it and push Live here down.
4. **Reveal cards show the planets as revealed, and they don't turn.** A drag on a reveal card
   would fight with choosing it. There is no big planet picture on the reveal: the cards are
   the pictures.
5. **The poll's total is no longer shown.** Each card shows its share as a bar and a
   percentage. The old total line had no place on the cards, and on a quiet day the
   total only told you how few played.
6. **Planet I is chosen when the pick screen opens.** That way the brochure always has a
   planet in it, and nothing hints at which planet to pick.
7. **The surveyor card goes in THE PLANET fold** on phones (with the facts), and in the facts
   column on desktop, so the ending stays short.
8. **Diary entries know what they are about** through a hidden `about` field on each log
   entry (a fragment id). It is not enumerable, so it never reaches JSON, and the legacy hashes
   don't change. About 60% or more of entries carry one (tested). Moods come from the danger
   kind first, then the fragment's tags.
9. **The year track only draws ticks for entries already read**, plus a ▼ over the entry on
   show. A tick for every entry would show a short (fatal) year before you read it.
10. **Phone stat boxes use VT323 for their labels.** "SURVIVED" in the pixel font is 80px wide,
    which is wider than a quarter of a phone's panel. The numbers stay in the pixel font.
    Desktop keeps the pixel font for both.
11. **Long planet names wrap between words on phone cards** ("Opportunity Ridge (Lot 25)"), at
    16px, instead of breaking inside a word.
12. **Toasts sit just above the thumb bar on phones**, not over it.
13. **Earlier entries in the diary's stack don't slide in.** The stack is rebuilt on each page,
    so the slide replayed on every entry.
14. **Old screens' CSS removed:** the pick grid and phone carousel, the map's side panel and
    phone sheet, the old diary page, the result card and the poll table.
15. **The mockup pages (`ui-review*.html`) were deleted** after the build, as you asked. This
    log and the spec keep what they decided.

## Checked

- `bash scripts/test.sh`: all pass.
- Screenshots read at 412 × 915 and 1280 × 800: the pick (map and list), the diary, the reveal
  (daily death, daily survival, endless), and OPTIONS. No sideways overflow on any of them.

## Questions for you

1. Phone stat box labels are now in VT323 (decision 10). Fine, or would you rather have shorter
   pixel-font labels (e.g. LIVED for SURVIVED)?
2. The poll total is gone (decision 5). Do you miss it?
3. The diary's planet is small on phones (150px, with the day counter beside it). Bigger, now
   that it reacts?

## Round two (after the user's review)

The user's notes, each fixed:

19. **OPTIONS moved the header's buttons** (desktop and phones). The panel's slot was a flex
    item in the header bar, so opening it added a gap. It is `display: contents` now: the panel
    still floats, and nothing in the bar moves.
20. **Map view has no card row** (phones and desktop): the map's planets are what you tap, and
    phones need the room. The row is still built, unshown, to keep the selection for the keys.
    List view keeps it.
21. **The diary shows only the entry on show.** The stack of earlier entries is gone (Prev
    reads them). The text box holds every entry of the year invisibly in one grid cell, so it is
    as tall as the longest entry from the start and Prev / Next never move. *(My call: a box
    sized to the longest entry, rather than a fixed height that might clip one.)*
22. **The reveal's cards were too tall.** The poll's slot kept 26px even when empty (lost, or
    not yet there). It takes no room now, and bar and percentage share one line.
23. **Phone reveal: a small stamp on the verdict's line** (24px), with the day and why under it
    at full width.
24. **The version on phones** is hidden from the header's day line, where a real tag (v0.1.0)
    would wrap it beside Daily | Endless. Help ▸ About still shows it.
25. **The brochure's head** (List view on desktop squeezed it into a narrow side column; phones
    kept it beside Live here). One layout everywhere now: I · NAME with Live here at its right,
    then a rare world's badge, PIP and the stats line at full width, then the facts.
26. **The desktop diary** had an empty band over the text box once it held one entry. The day
    counter sits beside the planet (240px) and the entry is centred against them.
27. **Desktop List view: the cards two by two on the left, the brochure on the right**, like Map
    view (the user's ask). The gold card's ▼ is dropped there, as it would point at nothing.
28. **Phone stats have labels again**: each number over its label in small VT323 (played,
    survived, streak, best), where they were bare numbers before.
