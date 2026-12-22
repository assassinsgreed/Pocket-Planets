---
name: writing-planet-content
description: "Use when adding or editing Pocket Planets content in js/content/ (worlds, skies, quirks, lifeforms, twists, either-way bond creatures, rare worlds, abstract worlds, modifiers, Codex entries, brochure lines), when writing or fixing diary lines (log, story, omens, escape, aftermath, death, survive, meet, rescue, clue), or when a diary reads generated, flat, repetitive or contradictory."
---

# Writing planet content

## Core principle

Every planet should feel **hand-curated, not generated**. Each fact on the card bears on how the
year goes, the diary tells one connected story, and the world makes sense by its own strange rules
and the shared lore. The user steers this by reviewing samples, and these rules come from those
reviews.

Field-by-field schema, test limits and file placement: [schema.md](schema.md).

## Voice

- Plain, concrete, short sentences. **Second person** in diary lines ("You find...").
- **British spelling** (colour, jumper, fortnight, tea). Almost no em-dashes: use full stops,
  commas and colons.
- Surreal and alien, never "Earth with the dials turned". "Hot desert, 1.2g" fails; "The dunes
  migrate north every night, singing" is the target.
- Strange **with a logic**: a history, a cause, or one open question. No random surrealism ("the
  sky is a spoon"). **Show** a mystery, never state it ("There is a strange secret here" fails).
- Mixed tone: some funny, some eerie, some sad. Not all at maximum weirdness, and friends are not
  always cute.
- Brightwell's copy (brochure, modifiers, PIP) is relentlessly upbeat corporate spin that
  undercuts itself: "Waivers available at the gate." "Swimming lessons not included."
- **Original only.** Never reuse HelmetSimulations' planets, creatures, names, text or lore, not
  even their examples, which set the quality bar.

## How a year should read

| Rule | Fails | Works |
|---|---|---|
| Facts matter to the outcome | a quirk nothing counters, worsens or tells | a quirk that `counters`, `aggravates` or tips a bond |
| Deaths are set up: calm, then dangerous, then dead | "Lovely quiet day." then the death | omens that escalate in the weeks before |
| Warnings come close to the death | first omen 100 days before | omens in the last 30–60 days |
| A survived danger shows how | an omen, then nothing | omen, then `escape` |
| Earlier events matter again | an attack forgotten | `aftermath` injury, then the killer's `hurt` line |
| Premises play out | "tidally locked" that never comes up | the locked day/night shapes the story |
| The diary doesn't restate the card | log = card text reworded | log adds a new event or detail |
| A hidden quirk's `log` is a discovery | "The moss here glows." | "Past the ridge you find moss that glows when you whistle." |
| A reveal needs a set-up | "It all happened before" from nowhere | earlier entries the reveal explains (`late: true`) |
| One danger thread per fatal year | two unrelated threats competing | the killer plus at most one other |
| No repeated flavour lines | the same humming air twice | `log` arrays give variants |
| A harmless twist promises nothing about the year | "The year goes perfectly." on a year you die | a strange fact that holds either way |
| A first sight is a first sight | "The sky shows it again" in the first entry | the diary's first mention describes, later ones repeat |
| Plain words for plain things | "the beans have gone off" (lint: `gone-off`) | "the beans have gone bad" |
| Phrasing fits the thing | "the waterspouts walked off" | "the waterspout wandered back out to sea" |
| A killer has room to build | one warning, then dead | two or three warnings that escalate |

- **`death` names the killer on its own.** It is often shown as the verdict without the diary:
  "you got lost in an ash blizzard fifty metres from home."
- **`escape` and `survive` lean only on what you always have** (the dome, ropes, your own body,
  high ground, lying flat), because the helpful quirk may not be on this planet.
- **Story beats hold up when spread over months.** The diary places them far apart, so avoid
  "a week later" or "it is still standing there"; write "every week" or "now".
- **A line may refer only to what its own fragment establishes.** If it assumes a seabed or
  solid ground, `excludes` the worlds that lack it (`bottomless`, `gas`, `vacuum`).
- **No contradictions.** Frozen seas beside boiling ones, airborne life in a vacuum, aquatic life
  on lava. Use trait tags and `requires`/`excludes`; theme rules live in `js/content/rules.js`.
- **Moons have no sky to describe.** Abstract worlds have no lava, seabed or weather unless their
  own fragments say so.
- **Pick-card text is fair, not a giveaway.** A twist `clue` hints without naming. A bond
  creature's card text is neutral about which way it will go.
- **Abstract worlds each feel distinct.** Don't echo another world's premise (the space whale was
  too close to the sky world's giants). Hazards belong to the world they fit (falling off an
  edge is the flat world's, not the cube's).
- **Surveyors** (traits, their diary lines, class knowledge, portraits): see the
  `pocket-planets-surveyors` skill.
- **A hurt line names the old hurt** ("Your old hurt slows you down, and..."), never "after last
  time": the injury may have come from another danger (lint: `hurt-last-time`).
- **A twist about a date is told on that date** (`at: 200`), or not at all.
- **Old lines are fixed with `REWRITES`**, from `rewriteFrom` on, words only; fixes that change a
  planet (`excludes`, `at`) go in `FIXES`. Either way, days already played keep the original.
- **Names** are words or real-sounding names, never a letter blob plus a number ("Heslaqu-8").
  A number or numeral is an exception, not the pattern: a few names may carry one ("Vessa IV",
  Brightwell's "(Lot 12)"), but most planets have none.
  Abstract worlds are named only from their shape's words.

## Lore

Read the lore bible at the top of `js/content/lore.js` before writing a `lore` link or Codex
entry: Brightwell Interstellar (cheerful, cost-cutting, SunnyDome™, NutriLoaf™, Clause 14), PIP
(well-meaning, badly calibrated, rates geology and ignores life), the Former Tenants (gone, but
their machines still run; doors warm, roads meet at a chair), the Driftfolk (never stay a full
year; hand cairns; blunt signs that are always right), and the mystery (occupancy keeps sleeping
worlds asleep; the lease is nearly up). Lore is seasoning: about a third of planets, and most of a
card is still the planet. Self-contained planet mysteries are welcome too.

## Before you finish

1. `bash scripts/test.sh` passes: balance (survival 35–50%, PIP top pick 52–62%, lore 25–45%,
   no quirk over 6%), schema, legacy hashes, reachability, and `lint`.
2. `lint` (`tests/lint.js`) checks the rules above that a machine can: a diary line that mostly
   repeats its card text, an escape that needs a cave or outpost, rock and hill lines on shaped
   worlds, two dangers competing in a fatal year, a line read in over 4% of years. A failure
   names the line: rewrite it, don't loosen the rule. `tests/lint-baseline.js` holds old lines
   frozen for played days; never add new content to it.
3. If old rounds changed (`tests/legacy.test.js` fails), the new content was not gated. See
   "New content and old rounds" in [schema.md](schema.md).
4. Read real diaries, not just the tests: `bash scripts/samples.sh "has=<your ids>&n=20"` prints
   them with lint flags. Grade each against the table above before any review round (see
   "Self-review" in the `pocket-planets-workflow` skill).
5. If a `visual.features` prop was added, the picture must agree with the text.
6. When the user gives review feedback that applies beyond one planet, add it to the table above
   (judgment) or to `tests/lint.js` (mechanical).
