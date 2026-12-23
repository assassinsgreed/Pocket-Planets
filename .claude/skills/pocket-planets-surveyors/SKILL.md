---
name: pocket-planets-surveyors
description: "Use when adding, renaming or tuning Pocket Planets surveyors: classes, traits (names, blurbs, guards, exposes, luck), how traits change a year and its diary (saved, got and quiet lines, {thing}, kinds), class knowledge lines, danger kinds and nouns, the endless crew, the surveyor's portrait and look, or the screens that show a surveyor (status strip, reveal, Crew tab, help). Also when a review says a surveyor didn't fit the year, or a trait line or description reads oddly."
---

# Pocket Planets surveyors

Every round from `CONTENT.charactersFrom` is played by a surveyor: a class with one fixed trait and
1–2 random ones. Traits move the odds on **harsh** dangers, by kind, and tell a line or two of the
diary. The planets themselves never change: everyone on a date gets the same four.

The full mechanics are in `docs/DEVELOPMENT.md` ("Surveyors"); the decisions and the user's
answers are in `docs/superpowers/specs/2026-12-19-characters-decisions.md`. The general rules
(`pocket-planets-invariants`, `writing-planet-content`, `ps1-ui-style`) all still apply.

## Where things live

| What | File |
|---|---|
| Classes, traits (name, blurb, guards / exposes / risk, clashes), names | `js/content/surveyors.js` |
| Each trait's `saved`, `got`, `quiet` lines | `js/content/surveyor-lines.js` |
| A danger's kinds, its `NOUNS` name, `KIND_NOUNS` fallbacks | `js/content/kinds.js` |
| Class knowledge (`CLASS_LINES`), rewrites (`REWRITES`), planet fixes (`FIXES`) | `js/content/rewrites.js` |
| Risk knobs: `guardedRisk`, `exposedRisk`, `minRisk`, `maxRisk`, dates | `js/content/index.js` |
| Rolling surveyors, the crew, `traitSign` | `js/surveyor.js` |
| Odds and diary lines (`traitLines`) | `js/fate.js`; `fateFor`, `checkRound` in `js/generator.js` |
| Why line (`traitLine`), chips | `js/ui/explain.js` |
| Portrait | `js/render/surveyor.js` |
| Strip, chips, handover, Crew memorial | `js/ui/surveyor.js`; the phone fold in `js/ui/app.js` (`renderPick`) |
| Tests | `tests/surveyor.test.js`, balance in `tests/balance.test.js`, lint in `tests/lint.js` |

## Traits

A trait is **something about the person**, and it comes from **the job**.

| Rule | Fails | Works |
|---|---|---|
| The name is a habit or quality | "Safety Seminar", "Late-Night Fixes", "Company Badge" (an event, an object) | "By the Book", "Never Clocks Off", "Knows the Company" |
| The name comes from the job | "Homesick", "Upbeat" (anyone) | "Absorbed in Plants" (botanist), "Quota-Driven" (planetcracker) |
| The blurb opens with what you are like (test: a "you" in the first sentence) | "One more sample, past that ridge." (a diary moment) | "You follow your curiosity without thinking." |
| Then it says what that does, plainly | "into the dark, the storm, the wrong way" (word salad) | "You get lost, fall off things and meet animals." |
| Plain phrasing | "You have never met an animal, a jungle or the sea without screaming at it." | "You avoid the outdoors, and panic when it finds you: animals, jungle, the sea." |
| Luck traits say so | (an effect the player has to guess) | "...Bad luck finds you more often." |

- Name 20 characters at most, blurb 20–100. Ids never change once shipped (the album and Register
  keep them); before shipping, rename the display name and keep the id.
- Effects: `guards: [kind]` (an uncountered harsh danger of that kind drops to `guardedRisk`),
  `exposes: [kind]` (a harsh danger of that kind rises to `exposedRisk`, even countered),
  `risk: n` (careful 0.35, reckless 1.8). Lethal dangers are never touched.
- `clashes` (symmetric): two traits in one pool that pull opposite ways on a kind. A surveyor never
  holds both.
- A new kind on a trait needs a line tagged with it (the test checks coverage).

## Diary lines

| Rule | Fails (from reviews) | Works |
|---|---|---|
| Name the thing, no bare "it" (test) | "You poke it with a probe. It pokes back." | "You open up {thing} to see how the insides work, and wake everything inside." |
| Say what happened, not "it happens" (test) | "You are miles away when it happens." | "Lost in a daydream, you walk straight into the path of {thing}." |
| No empty bravado (test) | '"Watch this," you say. Then it watches you.' | "You always went one metre deeper..." |
| `{thing}` for a living or machine danger | "The creature comes round the dome." (on giant ticks) | "You find {thing} at the dome door..." → "the giant ticks" |
| Tag every guard/expose line with `kinds`, covering all the trait's kinds (test) | one line for "storms, cold, ice" that talks about cold | a cold line and a separate storm line |
| The line must fit every kind it is tagged with | "the wind and the cold" on a hot sandstorm; "heavy gravity" on a flat world's tilt; "the ground rolls" in a flood | "every storm goes straight through you"; "the pull of the ground"; "the water comes up round you" |
| Luck lines hang on the warnings the diary just showed (test) | "It was the most fun you have had all year." | "Anyone else would read the warnings and stay in." |
| The person did something | "That is what saves you." | "You rope up, take the slope slow and get home." |
| Lean on nothing the planet may lack | caves, outposts, soil, hills, rocks | the dome, ropes, your body, high ground |

- **`{thing}` grammar:** it may be one creature or many ("the voice mimic", "the hermit crabs"),
  so put it where no verb has to agree with it: after a verb or preposition ("you meet {thing}",
  "the path of {thing}"), never as the subject of a present-tense verb. `NOUNS` names every danger
  with a living or machine kind (test); others fall back to `KIND_NOUNS`.
- The engine picks the line for the danger's **main kind**: its first kind the trait touches
  (toothed flowers are `['plants', 'bites']`, so a plant line, not a creature line). Order kinds in
  `kinds.js` with the main one first.
- `saved` is told just before how you got through the danger; `got` after its last warning; luck
  lines only when the diary has shown a warning. A full diary gives up a generic or plain day.
- `quiet` lines: a day in the person's voice, two or more per trait. Light, specific, funny.

## Class knowledge

Where a job would know better, that class tells a danger's diary lines its own way
(`CLASS_LINES`): the Rep knows the Brightwell advert's product, the recall notice and Appendix Q; a
medic knows soft bones from the ward. Diary fields only (`log`, `story`, `omens`, `escape`,
`death`, `survive`), never the card, so the pick is the same for everyone. Arrays keep the
original's length. Every class should know something (test).

## Changing lines rounds have already shown

Days already played never change. Fixes to old lines go in `REWRITES` (words only) or `FIXES`
(`excludes`, `at`: things that change a planet) and apply from `CONTENT.rewriteFrom`, a date
nobody has played yet. The lint baseline lists frozen originals; take an id off when its line is
fixed for good.

## Balance (`bash scripts/test.sh balance`)

- Survival 35–50% for every class; the round check fires on 5% of rounds or fewer.
- Each trait changes 3–15% of outcomes (a guard on too few kinds falls under: widen it with a kind
  that fits the job).
- Home worlds (an uncountered harsh danger the fixed trait guards): the class lives at least 8
  points more often than other classes there, and at most 8 points more than its own average.
  An informed pick, never a win button. Tune with the knobs or the traits, never by loosening tests.
- When a misaligned surveyor dies late in the year, that is the danger's own `window`, not the
  trait: traits change whether, not when.

## Appearance

- The portrait is a low-poly bust drawn by a tiny software rasterizer (`js/render/surveyor.js`,
  40 × 44 px, Bayer-dithered like the ships, up to about 320 triangles), scaled up pixelated.
  Frames: 80 × 88 on desktop, 60 × 66 on phones, 40 × 44 in the status strip.
- The look (`LOOKS` in `js/surveyor.js`: skin, suit, hair, hair colour, prop colour) is rolled on
  its own stream (`fork('look')`), so changing it never changes traits. The class picks the prop
  (`prop` on the class: jar, goggles, hardhat, brim, tie, visor, cross, bubble).
- It turns slowly only while FX is on and motion isn't reduced. Colours come from the palettes at
  the top of the renderer; keep them readable on `--panel`.

## Screens

- Pick screen: the status strip under the header (`js/ui/status.js`) holds the surveyor, the
  modifier tag and the stats; trait and modifier taps share one detail row. On a phone it folds
  (portrait, NAME · CLASS, chevron; then modifier tag and stats) and remembers `briefOpen`.
- Trait chips show + / − and the blurb on tap; endless shows `???` for traits not yet learned.
- Reveal and Records: the Surveyor block; the why line names the danger by kind ("Green Thumb saw
  you through the spores.") and never says "trait".
- Endless: the handover card after a death, and the Crew tab memorial.
- Shares add only "as the {Class}".

## Before a review round

1. `bash scripts/test.sh` passes (quote the surveyor balance metrics if they moved).
2. `bash scripts/samples.sh "n=14&seed=<date>-<new>&surveyor=1&trait=decided"`. The seed must hold
   a date from `charactersFrom` on.
3. Read every diary against the tables above: does the trait's line fit this danger, this planet,
   this person? Fix, reprint on a new seed, read again.
4. Hand over the REVIEW LINK (`review.html` shows the surveyor, traits and what they did, with the
   "Surveyor fits the year" aspect). Every note becomes a fix and, where it applies beyond one
   planet, a test or a row in this skill.
