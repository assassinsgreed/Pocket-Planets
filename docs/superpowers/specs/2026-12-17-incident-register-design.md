# Incident Register, and a Codex earned by your own picks

Date: 2026-12-17
Status: awaiting approval

## Intent

Right now dying only resets your streak. That wastes the death lines, which are some of
the best writing in the game. Separately, the Codex unlocks from all four revealed
planets, so its 46 entries run out within about two weeks, or one afternoon of
endless play. Both collections should record **what your own choices led to**. That
gives dying a reward and makes the lore last longer.

## Decided with the user

- **Incident Register:** a collection of the deaths you have *triggered*. An entry
  unlocks only when your picked planet kills you. Deaths in both daily and endless
  mode count. Deaths shown on the reveals of the other three planets do not.
- **Codex:** lore unlocks only from the planet you picked. The other three planets
  no longer unlock anything.

## Calls I made (for review)

- **Lore unlocks whether you live or die** on the picked planet, because the pick is
  what counts. Endless picks unlock lore too.
- **Codex entries already unlocked stay unlocked.**
- **The register starts empty.** Old album snapshots keep the death line but not
  which fragment caused it, and filled-in templates make matching unreliable. Past
  deaths are not backfilled.
- **What an entry holds:** the cause (a fragment id), the death text from the first
  time it happened (e.g. "the moon hatched, and the hatchling came down for its first
  meal: you."), the planet's name, the date, the day of the year, and how many times
  you have died this way. Dying the same way again only adds to the count.
- **Where it lives:** a second tab in the Album ("Planets | Incidents"), not a new
  header button. The header already has six buttons on a 412px phone, and both tabs
  are a record of your picks.
- **Layout:** `INCIDENT REGISTER · 12/225` at the top, then groups by the killer's
  kind (World, Sky, Quirk, Lifeform, Twist), each showing `found/total`. Recorded
  entries are listed newest first. Locked ones show only as "N unrecorded", not as
  225 rows of ▒▒▒.

  ```
  INCIDENT REGISTER · 12/225
  TWISTS 3/51
   #031  Day 301 · Vessa  ×2
         the moon hatched, and the hatchling came down
         for its first meal: you.            4 DEC 2026
   ...   48 unrecorded
  QUIRKS 6/91
  ```
- **On the reveal:** a new death shows a "NEW INCIDENT" chip like the "new Codex
  entry" chip, which opens the register. A repeat death shows nothing. It gets its own
  sound only if one fits the existing set; otherwise it reuses the Codex jingle.
- **Total:** every fragment that can kill you (`danger` harsh/lethal, or `dooms`),
  counted from the content, so new content raises the total without extra work.
- The README's "you don't need to pick a lore planet" line and the Help page wording
  change to match. The `commitPick` doc comment changes too.

## Approaches

There's one sensible way: record the death in `commitPick` next to the history and
lore writes, and store it under a new `pp.register` key in the same style as the
others. Deriving the register from album snapshots doesn't work, because the album
caps at 300 entries and trims itself under quota pressure.

## Constraints

- Storage errors must never stop the game (the same rule as the rest of `storage.js`).
- Recording a death must not change any planet or fate. It only reads `fate.causeId`.
- The phone baseline (412 × 915) must not get horizontal scrolling.

## Left to the builder

The exact styling, the incident numbering (the order fragments appear in the content
is fine), and the tests: a death unlocks once and counts repeats, other planets'
deaths and lore don't unlock, and existing Codex unlocks survive.
