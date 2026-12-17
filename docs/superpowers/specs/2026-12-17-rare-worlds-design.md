# Rare worlds

Date: 2026-12-17
Status: agreed in conversation ("just implement it and we can iterate")

## Intent

Give players a reason to keep playing endless mode, and give friends a "you won't
believe what came up today" moment. About one planet in 200 is a rare world: written
by hand around one premise, marked as rare before you pick, and collected only if you
pick it.

## Decided with the user

- **Fixed core, varying details.** A rare world's name, look, world, sky, twist, rare
  title and its own diary lines are always the same. Its quirks and lifeform are drawn
  as usual, so the year can end either way. Each rare world is written so the details
  that vary decide the outcome.
- **12 rare worlds at launch**, written by Claude and reviewed by the user in
  `review.html` before they ship.
- **About 1 in 200 planets**, in daily and endless alike, decided by the round's seed,
  so friends share a rare day. At most one rare per round. The game can't steer you
  toward rares you haven't collected, because rounds are the same for everyone.
- **It counts only if you pick it**, whether you live or die. A death there goes in
  the Incident Register as usual.
- **Look:** gold pixel sparkles twinkle around the planet on the map and in the list,
  and its name turns gold (mockup option A). The pick card shows a "★ RARE WORLD"
  badge, and the rare title stays hidden until the reveal, like the twist. The reveal
  shows the title and, the first time, a "RARE FOUND: n/12" chip. In the Album, rare
  worlds get gold-framed tiles and a "RARE WORLDS n/12" count. Rares you haven't found
  show as a number only.
- **Share text** gains a line naming the rare world, e.g.
  "🌟 Rare world: The Ark That Never Left". It still hides your fate.

## Approach

`js/content/rares.js` holds the records: `{ id, title, name, world, sky, twist,
favour }`. `world`, `sky` and `twist` are ordinary fragments with `r-` ids, kept out
of the normal pools. `favour` lists counter tags whose quirks get extra weight, so
the outcome really varies. `generateDay` makes one seeded roll per round
(`<seed>#rare`): a 2% chance (4 × 1/200), then a slot and a rare. That slot is built
by `generatePlanet` with the rare's core fixed and the rest drawn normally, and goes
through the normal fate system. The fix that keeps 1 to 3 survivors a day never
rerolls the rare slot.

Rejected: rares as rarely weighted fragments in the normal pools (their rarity would
drift with modifiers, and the core can't stay together), and fully scripted rares (the
"fixed" option the user turned down).

## Calls Claude made

- The collection is stored under `pp.rares`, `{ [id]: { date, name, survived } }`,
  not derived from the album, because the album trims itself.
- Rare worlds' deadly fragments join the Incident Register catalogue under their kind.
- `?debugRare=<id>` (localhost) puts that rare world in slot I of today's round, and
  `review.html?rares=1` shows all twelve for review, each on a few seeds.
- A balance test requires each rare world to be survived on between 15% and 85% of
  seeds, and the overall rate of rare rounds to stay near 2%.
