# Story threads and variety: design

## Intent

After a few dozen rounds the player starts to see the machinery. Some planets always end the
same way: the lava lattice's plate always sinks, the beetle always fights another beetle, and
the ice world's death is always freezing in bed with your coat on. Arrival and filler lines
("You are the only passenger...", the sky-naming contest and "Tuesday") come round again and
again. And too many diaries read as a list of unrelated facts, so the ending lands from
nowhere. The user loves the years that are about the planet they picked and build to an ending.
This work gives every year one thread that the other facts feed into. It writes the lines that
change most with the planet, and adds a lot more content, so the same planet type can end in
many different ways. It also turns the reveal's "SAVED YOU" / "MADE IT WORSE" tags into plain
+/− survival percentages, shown only after the pick.

## Goals

- **One thread per year.** Each diary has a main thread: the danger that ends or nearly ends
  the year, or the planet's story on a safe year. The other facts tie into it where they can,
  instead of standing alone.
- **Endings are built up.** The thread gets an early, harmless first sign, then its warnings,
  then the end. No ending comes from nowhere.
- **Many outcomes per planet type.** Ice, hot, wet, forest, gas, abstract and the rest each
  have enough dangers, and enough versions of each death and escape, that a planet type
  doesn't feel solved after a dozen visits.
- **No world has a single built-in fate.** A world whose danger is part of the world itself
  (about 24 of 85 today, like the lava lattice and the ice world) gets several possible
  dangers instead of one.
- **Lines that adapt.** Deaths, escapes and warnings come in several versions, and some change
  with the season, the time of day or what is on the planet, so the same danger reads
  differently from one year to the next.
- **Fewer repeated filler lines.** Bigger arrival and quiet-day pools, rotated so a line
  doesn't come back for weeks.
- **More of everything:** stories, quirks, life, modifiers and dangers. Freshness lasts.
- **Reveal in numbers.** After the pick, each fact and trait that mattered shows how much it
  moved your survival chance ("+25%", "−40%"), replacing the wordy tags.

## Non-goals

- No change to how a planet is chosen, how fair it is or how often it kills: survival 35–50%,
  PIP's top pick 52–62%, and the other balance ranges stay as they are.
- No percentages, danger badges or new hints on the pick screen. The pick screen stays as
  it is.
- No use of the player's own history to avoid repeats. Everyone on a date reads the same
  diary, as now.
- Not a rewrite of every existing line. Old content keeps working, and the new fields are
  added over time.
- Lore seasons (next on the roadmap) are separate work.

## Anti-goals (it works, but it failed)

- **Ties that read as mad-libs.** "The glowing moss glows dimmer as the cold sets in" on every
  cold year is a new pattern, not variety. Each tie line has to be written for its own fact
  and kind of danger, and the same fact on the same kind of danger should have more than one
  line once it's common.
- **Every fact forced into the thread.** A quirk that has nothing to say about the cold keeps
  its own line. A tie is used only where one has been written, never made up from parts.
- **Fill-in-the-blank deaths.** "You died of {danger} while {doing}" fails. Variants are whole
  sentences, written by hand. Only small, safe slots ({name}, {season}, {thing}) are filled in.
- **More content, same feel.** Fifty new ice dangers that all end in "you froze" are not
  variety. New dangers need different causes and different ways of ending.
- **Percentages that look like noise.** "+3%" on a fact that barely mattered, or numbers that
  don't add up to what happened. Small effects are left off, and the numbers must agree with
  the outcome.
- **A changed past.** Any day already played reading or ending differently.

## Approaches

1. **Just write more.** More dangers, more variants, bigger pools, same way of putting a year
   together. Cheap and safe, but it leaves the "loose facts" feel and only delays the patterns.
2. **A thread for each year, lines that adapt, and a content push (chosen).** Changes how the
   diary is put together, so facts tie into one thread and endings get built up. Adds variants
   to the lines that repeat most, plus a large content push. More work up front, but it goes
   at the cause.
3. **Hand-written plots.** Whole storylines picked to fit the planet. The most connected
   stories, but each is expensive, so they'd repeat sooner than approach 2.

The user picked 2, "as long as we can pump up the number of stories, planetary traits,
modifiers, dangers, etc to keep content feeling fresh". So the content push is part of the
work, not an extra.

## Design

### Gating

Everything here starts on a new date, `CONTENT.threadsFrom`, set to the deploy day and never
earlier than today. Rounds before it generate exactly as they do now, and `tests/legacy.test.js`
pins them. *(My call: one date for the whole feature, with content waves using `freshPack`-style
gating on their own dates if they ship separately.)*

New random choices (which variant, which tie, which rotation) each get their own rng stream
(`fork('variant')`, `fork('tie')`), so wording never changes who survives.

### 1. The thread

The year's thread is picked from what the diary already knows:

- A fatal year: the killer.
- A lived year with a danger told on the page: the danger closing the year (`endFragment`).
- A safe year: the story being told (the world's own story first, as now).

The thread runs in acts:

1. **First sign** (new field `foreshadow` on dangers): one harmless-seeming line early in the
   year, before anything is wrong. "The frost on the inside of the dome makes a fern pattern.
   It is very pretty." Placed between day 10 and halfway to the first warning. Optional: a
   danger without one still works as now.
2. **Warnings** (`omens`, as now, close to the end).
3. **The end**: `death`, or `escape` then `survive`, as now.

### 2. Ties

Any non-danger fragment (world, sky, quirk, life, harmless twist) may carry
`ties: { <kind>: line | [lines] }`. A kind is one of the danger kinds in `js/content/kinds.js`
(`cold`, `storms`, `beasts`, ...). When the thread is a danger and its main kind has a tie on
another fact, that fact's diary line is its tie line, not its plain `log`. Tie lines go between
the first sign and the end, so they feel like the thread tightening.

- Example: the singing-crystals quirk, `ties: { cold: 'The crystals have gone quiet. You can
  hear the ice creaking instead.' }`.
- On a safe year with a story, ties match the story fragment's tags instead
  (`ties: { tag:orchard: ... }`). *(Builder's call how to spell tag ties versus kind ties.)*
- At most two tie lines per year, and fewer untied facts get a plain line when ties are present.
  The diary still holds up to ten entries. *(My call: a year with a strong thread gives up a
  generic quiet day before it gives up a tie.)*
- Ties are flavour only: they never change the outcome. Counters, aggravates and bonds are
  still where facts change the odds.
- Dangers that don't end the year (the one "other danger" a diary may tell) get no ties, so
  there's still only one thread.

### 3. Lines that adapt

- **Variants.** `death`, `escape`, `survive`, `aftermath`, `hurt` and each `omens` entry may be
  an array. One is picked on the `variant` stream. `death` variants must each name the killer
  on their own (the verdict is shown without the diary).
- **Omen pools.** `omens` may hold more beats than a year shows. The diary keeps them in order
  and takes the first, the last and a pick of the middle, so the build-up reads differently from
  year to year. *(Builder's call: the exact marking, e.g. `omenPool`, or `omens` longer than
  `omensShown`.)*
- **Context slots.** A small set of safe slots that change with the year: `{season}` (from the
  day: "the long cold", "the thaw"), `{when}` (morning, night), plus the existing `{name}` and
  `{thing}`. A line uses a slot only when every value reads right in it.
- **Conditional variants.** A variant may carry `requires`/`excludes` tags like a fragment
  (`{ text, requires: ['dark'] }`), so the ice world's death on a dark-sky planet is a
  different death from its death under a white sun.
- The surveyor's class lines (`CLASS_LINES`) and trait lines keep working. A class line
  replaces a variant set the same way it replaces a single line now.

### 4. No single built-in fate

A world that carries its own danger today (the lava lattice, the ice world and the rest, about
24) gets `dangers: [ ... ]`: three or more possible dangers in its own style, one picked per
planet on the generation stream. The world's current danger stays as one of them. Picking is
part of making the planet, so this goes through `threadsFrom` gating and the legacy test. Card
text that names a specific danger moves onto the danger, so the card stays fair.
*(My call: the world's text stays about the world. The danger chosen shows on the card the
way a harsh quirk does now.)*

The beetle and other abstract worlds get the same fix through more content (below), since their
dangers are already separate quirks.

### 5. Fewer repeated filler lines

- Arrivals: from about 19 general lines to 60 or more, plus more local ones per theme.
- Generic quiet days: from about 45 to 120 or more.
- **Rotation.** General lines are split into rotating sets by date: each set rests for a few
  weeks after its turn, so the same arrival can't show up two days running for everyone.
  This uses only the date, so it's the same for everyone. *(My call: about six sets, and a
  line rests for five weeks.)*
- Single lines that stick out (the sky-naming contest, "Tuesday") get variants or weight caps.
  The existing lint check "read in over 4% of years" runs on general lines too, at a lower
  limit. *(Builder's call on the limit, based on the counts.)*

### 6. The content push

Targets, so the work has a finish line. *(My call on the numbers. Overrule freely.)*

- **Dangers by theme.** Every common theme (ice, hot, desert, wet and ocean, forest and jungle,
  fungal, gas, crystal, caves, storms) has at least 10 harsh or lethal dangers with different
  causes. Today ice has about 15 cold-kind dangers in total, but few of them can turn up on the
  same planet.
- **Abstract worlds.** Each has at least 6 dangers of its own, and 3 or more stories (today
  about 3 dangers and 1 to 3 stories).
- **Variants.** Every danger that can be a thread has at least 2 deaths, 2 escapes and a
  `foreshadow`. Start with the most common dangers (by how often they kill in the balance run).
- **Ties.** Every common quirk, sky and life fragment ties to at least 2 kinds.
- **Stories.** Worlds and the common quirks get more stories (each fragment's `stories` holds
  more arcs), with stories for 30 more fragments overall.
- **Modifiers.** From 16 to about 30, including ones that bend the story, not just the odds
  (e.g. a week where every planet has visitors).
- All of it follows the `writing-planet-content` and `pocket-planets-surveyors` rules, and
  passes `lint` and balance.

The content goes in waves, the patterns the user named first:

1. The thread engine, ties, variants, rotation and the reveal numbers, with enough content to
   show them: the ice world, the lava lattice, the beetle, and the most common arrival and filler
   lines.
2. Ice, hot and wet themes, and the built-in-fate worlds.
3. Abstract worlds.
4. The rest of the themes, stories and modifiers.

Each wave gets a review round (`review.html`, fresh seeds) before the next.

### 7. The reveal in numbers

After the pick only. The pick screen doesn't change.

- **Your chance.** For each planet, the survival chance it had for this surveyor is worked
  out exactly. It isn't sampled: the only dice are the one risk roll and a bond's coin flip, so
  the chance can be calculated.
- **A fact's effect.** The change in that chance if the fact weren't there: work the chance
  out again without it and subtract. A trait's effect is worked out the same way, without the
  trait.
- **Chips.** `KILLED YOU` stays on the killer (or `WOULD KILL YOU`). Every other fact or trait
  that moved the chance by 5 points or more gets a chip with the number, rounded to 5:
  `+25%`, `−40%`. A trait's chip reads `BY THE BOOK +20%`. The "SAVED YOU", "MADE IT WORSE",
  "SAW IT OFF", "COUNTERED" wording goes. Bond chips (`BEFRIENDED YOU` and the rest) stay as
  words, with the number added when it's big enough.
- **Summary line.** "Your odds here: 60%." replaces the "What saved you" / "made it worse"
  sentence and the trait sentence ("By the Book saw you through the storms"). The luck line
  stays ("Luck was on your side: that danger often kills.").
- **Planets you didn't pick** show the same numbers for your surveyor.
- **Endless** keeps hiding traits not yet learned: their chip shows `??? +20%`.

*(My call: dropping the words and keeping only the numbers, and keeping "KILLED YOU" because
a percentage can't say what happened.)*

### Tests

- Legacy hashes unchanged before `threadsFrom`.
- A fatal year from `threadsFrom` on, with a killer that has a `foreshadow`: the first sign
  comes before the first warning and after day 10.
- Ties: a tie line appears only when its kind matches the thread, at most two per year, and
  never on a fact whose danger is not the thread.
- Variants: every `death` variant names the killer (the existing `death` checks run on each
  one), and variants never change `survived` or `day` (same seed, wording stream swapped).
- Rotation: no general arrival line on two days in a row across a year of dates.
- Built-in fates: each listed world can turn up with every one of its dangers.
- Reveal numbers: for a set of seeded planets, the shown chance matches a brute-force count
  over the risk roll and coin flip. A fact's chip agrees in sign with what it did.
- Content targets as a coverage test (dangers per theme, dangers per abstract world, variants
  on common dangers), so later content can't drop below them.
- Balance, PIP and lint as now.

## Left to the builder

- The exact field names (`foreshadow`, `ties`, the omen-pool marking, tag ties versus kind
  ties).
- Where the exact-odds calculation lives (likely beside `evaluateFate` in `js/fate.js`, used by
  `js/ui/explain.js`).
- The rotation scheme's details and the lint limit for general lines.
- The order of content inside each wave.
- How the chips look (see the `ps1-ui-style` skill).
