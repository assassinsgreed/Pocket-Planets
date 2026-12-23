# Wonders: decisions log (built while you were away)

Branch `wonders`, nothing committed or pushed. You asked for: a Rubik's-cube world, six new abstract worlds, dinosaurs, and more class-tied stories. All four are in.

## Decisions

1. **A third content date, `wondersFrom` (2026-12-25).** New content is hidden from rounds before it, so no day already played changes. `newFrom` and `charactersFrom` stay put. The legacy hash tests still pass. *Please confirm the date at ship time (never earlier than the day it deploys).*
2. **The old cube is retired, not edited.** `w-cube` and its 17 quirks carry `retired: true` and drop out from `wondersFrom`. Days before it keep the old cube exactly.
3. **Puzzle cube.** 26 pieces, six biome-coloured faces, one slice turns each week and the turns add up. The dome rides its piece. Your face and your piece type (centre, edge, corner) are card facts. The tundra and lava faces carry their own danger (whiteout, vents) instead of separate quirks, weighted 2, so a biome is a fact and a risk in one. Opposite faces follow a real cube: white/yellow = tundra/desert, red/orange = lava/badlands, green/blue = jungle/ocean.
4. **The puzzle's stories are about the weekly turn** (a chalk countdown, a ribbon strip, gears), not biome stories, because a world's own story is always told first and a biome quirk's would never show.
5. **Six new abstract worlds,** each with 3 log variants, 1-3 stories, 3 skies, 8-9 harmless quirks (some are counters), 2-4 dangers, 3 life fragments (an ally, a danger, a story creature), 3 twists (doom, save, harmless) and names. Hulk (station wreck), topiary (garden), compass (wandering poles), carcass (skeleton), cheese, flesh. Each has its own shape; compass swings its field lines and flesh beats and buds.
6. **Dinosaurs are an ordinary world,** not abstract (`w-dino`, weight 0.5, so rarer). They share skies and generic content, plus 3 dangers (stampede, tar pits, a falling star, lethal and rare), pack hunters, a friendly runner, a long-neck, and 3 twists. I didn't make a dinosaur shape: it reads as a lush planet.
7. **Class stories.** 19 (world, class) pairs, covering all 8 classes, from `wondersFrom` only (`CLASS_STORIES`, `js/content/rewrites.js`). The class's own three beats replace the world's story when that class plays. Other classes and old rounds are untouched (tested). E.g. the Botanist waits in a hide for the jungle flower, the Rep finds the unmanned sales hut on the Brightwell estate, the Engineer tightens the one bolt in the mending ruins.
8. **Trait balance.** The new dangers diluted a few surveyor traits below the 3% rule (blast-happy, sea-legs, burns-easily, cheap-seals, shark-bait, sun-lover, night-blind). I gave the new dangers extra `kinds` where it made sense (night stampedes are `dark`, tar is `swamp`, a falling dome is `dome`). I did not touch the test. Same trick as soil-nerd last time.
9. **Not done:** bond creatures for the new worlds; class lines (`CLASS_LINES`) for new fragments; a dinosaur shape.

10. **Local testing of future content (your follow-up).** `wondersFrom` and `charactersFrom` are both **2026-12-25**, so surveyors and wonders go public together that day. In `js/ui/app.js`, on localhost or 127.0.0.1 only, any `*From` date later than the day being played is lowered to that day, so everything dated ahead is live when you run the game locally (and `?date=` still works). The live site never does this. Tests, `samples.html` and `review.html` are untouched, so the date gates stay tested.

## Checked
- `bash scripts/test.sh`: all pass (see the final count in the reply).
- Read samples for every new world (6 each); fixed the lines that failed the table (drone crumbs vs lettuce, slugs at dusk, "all year" in story beats, aggravates keys).
- Screenshots of all seven shapes read by me. Cheese dents looked like cracks, so they are dark holes now.

## Questions for you
1. Ship date: set `wondersFrom` to the deploy day. Is the 25th still right?
2. Do you want the dinosaurs as an abstract-style shaped world (a skeleton-green ball with a herd), or are ordinary-world dinosaurs fine?
3. Compass is the busiest shape (it animates the whole field). Any frame-rate worries on a phone?
4. A carcass world can draw the generic "sun sneezes" twist (it is `anywhere`). Fine, or tag it out?
