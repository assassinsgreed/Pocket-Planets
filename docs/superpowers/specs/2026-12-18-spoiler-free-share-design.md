# Spoiler-free sharing

## Why
Everyone gets the same four planets each day. Today's share text names the slot and planet
(`Picked II (Vellmoor) → ✅ survived`), the card shows the rendered planet, and the rare-world
line tells friends which pick is rare. A friend who hasn't played yet gets the answer.

## Goal
A share says how *you* did without saying *where* you went. Anti-goal: anything in the text or
card that identifies one of today's four planets (slot, name, art, rare status).

## Approaches
1. **Outcome only, Wordle-style** (picked): emoji year row plus streak; the card shows a shrouded planet.
2. Spoiler-free today, full reveal for past days from the album: possible later addition.
3. `||spoiler||` tags: only works in some apps, and the card art still gives the planet away.

## Design
**Text** (`shareText` in `js/share.js`):
```
Pocket Planets #42 🪐
🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩 survived 365 days
★ Solar Maximum
Streak 3 · 64% overall
https://…
```
On a death on day 147: `🟩🟩🟩🟩🟥⬛⬛⬛⬛⬛⬛⬛ died on day 147`.
- The 12 cells are months: one 🟩 for each full month lived, 🟥 for the month of death, then ⬛.
  The death month is `min(11, floor((deathDay - 1) / 365 * 12))`.
- The slot, planet name and rare line are removed. `shareText` stops taking `slot`, `name` and `rare`.
- The modifier line stays. It applies to the whole day, so it gives away nothing.

**Card** (`js/sharecard.js`):
- In place of the real planet: a shrouded planet. That's a dark disc with a faint rim light and a
  big "?". It's drawn the same way every time, so it doesn't follow the planet's shape (rings,
  for example).
- The name line reads `PLANET ???`.
- A row of 12 pixel blocks matching the emoji row, in the same green, red and dark colours.
- SURVIVED / DIED ON DAY N, streak, modifier and site stay.
- `drawShareCard` stops taking `planet` and `name`.

**App** (`share()` in `js/ui/app.js`): stops passing the slot, name, planet and rare title. The
image alt text becomes, for example, "Share card: died on day 147".

**Tests**: update the shareText tests in `tests/state.test.js` and the card test in
`tests/ui.test.js`. Add checks for the month row at day 1, day 365 and the edges between months,
and checks that the text never contains the planet name or "Rare".

## Left to the builder
The exact look of the shroud, and where the block row sits on the card.
