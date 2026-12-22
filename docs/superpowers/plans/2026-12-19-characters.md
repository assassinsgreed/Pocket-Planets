# Characters (Surveyors) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** draft, the user's answers folded in (2026-12-19, see **Decided with the user** at the
end). A spec (`docs/superpowers/specs/2026-12-19-characters-design.md`) gets written from this
before building. Remaining *(My call)* marks are still open to overrule.

**Goal:** You play a year on a planet as a named surveyor of one of 8 classes. Each surveyor has one
fixed class trait and 1–2 random traits, and those traits change who lives on which planet. Daily
mode: everyone gets the same surveyor for the date. Endless: one surveyor plays until they die, then
a new one is sent. The surveyor shows on the pick screen and in the planet record, drawn as a
low-poly PS1 bust.

**Why (player's side):** Daily picks become a matching puzzle: "I'm a botanist with a hasty streak,
so the vine world is fine but the cave world isn't." Endless runs gain a person to care about: you
learn what your surveyor is good and bad at, and they leave a record when they go.

**Architecture:** Traits plug into the fate engine's existing counter system and its one risk
roll. Today a danger is neutralised when the planet carries one of its `counters` tags, and a lone
uncountered harsh danger kills you if the planet's risk roll lands under `harshRisk` (0.25). A
trait can **guard** against harsh dangers with certain tags (they become a small risk roll), or
**expose** you to them (they become a risk roll at a higher chance, even when an ally would
otherwise have countered them). A third lever scales the risk itself (careful or reckless). Traits
move odds, never certainties, and a round check keeps 1–3 survivors for every surveyor: **you can
always win or lose, whoever you are, just more or less likely**. No new randomness enters `decide()`, so a surveyor whose traits
touch nothing on a planet gets exactly the fate everyone else gets. Surveyors are rolled from their
own seeded streams. Planets are generated without the surveyor, so endless rounds stay shared by
everyone.

**Tech Stack:** Plain ES modules, no build. Browser tests through `tests/harness.js`, run with
`bash scripts/test.sh [file]`.

## Design decisions this plan assumes

1. **Traits are tag rules, not survival percentages.** *(My call.)* Options were: (a) tag rules on
   dangers (chosen), (b) a hidden survival multiplier per world type, (c) scripted trait events. (a)
   is readable from the card, explainable on the reveal ("Your Green Thumb saw off the strangler
   vines"), deterministic, and learnable. (b) can't be learned or explained. (c) is a content
   mountain.
2. **Three effect kinds, nothing else:**
   - `guards: [tag]`: an uncountered **harsh** danger carrying any of these tags becomes a risk
     roll at `GUARDED_RISK` (about 0.08) instead of counting as a harsh danger. It never becomes
     certain safety: you can still lose.
   - `exposes: [tag]`: a **harsh** danger carrying any of these tags becomes a risk roll at
     `EXPOSED_RISK` (about 0.5), whether or not something on the planet counters it. It never
     becomes certain death: you can still win.
   - `risk: number`: scales every risk roll (0.5 careful, 1.6 reckless).
   The planet's death chance is the highest risk among its risky dangers, clamped to
   `[MIN_RISK, MAX_RISK]` (about 0.05 to 0.6), against the one roll the planet already makes.
   Because the roll is the same number for everyone, a guard can only turn a death into a life and
   an expose can only turn a life into a death: good alignment never hurts, bad never helps.
   Traits never touch **lethal** dangers, `saves` or `dooms` twists (the user's pick: harsh only).
3. **PIP stays surveyor-blind.** *(My call.)* PIP rates geology only, as now. Matching PIP's view to
   your surveyor is the player's job, and keeps PIP from becoming a win button.
4. **Generation ignores the surveyor; the 1–3 rule holds for every surveyor** (the user's answers
   to question 3 and its follow-up). Planets come from the seed alone, and the 1–3 survivable
   reroll runs without a surveyor, so daily and endless rounds are shared exactly as now. The
   surveyor only changes the fates on top. Every round must still have at least one planet you
   live on and one you die on, whoever you are: alignment changes the odds, never whether you can
   win or lose. After the surveyor's fates are worked out, a **round check** restores the rule
   when the dice went too far:
   - **No planet survived:** the planet that lives without a surveyor and has the lowest death
     chance for this surveyor turns lucky (it survives). There is always one: every round has a
     baseline survivor, and a surveyor can only kill on it through a risk roll.
   - **Every planet survived:** the planet that dies without a surveyor and has the highest death
     chance for this surveyor turns unlucky (it dies). There is always one: a surveyor can only
     save a baseline death through a guard, and a guard always leaves a roll.
   The check draws no randomness (ties go to the lower slot), sets `explain.luck` so the reveal
   says it was luck, and is the same code for daily and endless. A balance test keeps it rare, so
   the odds the player plans around are the real ones.
5. **Gated by `charactersFrom`.** Rounds dated before it have no surveyor and generate exactly as
   today. `tests/legacy.test.js` pins this.
6. **Who the surveyor is:** class, a name, a look (cosmetics), fixed trait, 1–2 random traits from
   the class's pool (never two that pull against each other on the same danger, e.g. a guard and an expose on spores). Rolled on stream
   `<date>#surveyor` (daily) and `endless:<date>#crew:<n>` (endless, n = 0 for the first surveyor of
   the day's run, +1 per death). Look and name come from forks of that stream, so a new name list
   never changes traits.
7. **The daily share names the class** (user agreed). The surveyor is the same for everyone that
   day, so "as the Botanist" spoils nothing. Never their traits' effect on a planet.
8. **Endless hides random traits until they matter** (user agreed). The fixed trait is always
   shown; random ones show as `???` until one first saves you, raises a danger against you, or
   shows in a diary on your pick. Daily shows every trait, because the daily is about planning.
9. **The crew memorial ships with the feature** (user agreed): a Records tab of past endless surveyors.
10. **Collections stay "your own pick only."** The register records who died (`as: classId`) on the
   first death; the album snapshot stores the surveyor as it was. Nothing records from unpicked
   planets.

## The 8 classes

The user named five (the Planetcracker replaced the Daredevil: mining and seismic activity);
Engineer, Field Medic and Diver were accepted for the other three. Trait names
and pools are still a first draft for the review round. Tags below are placeholders until the Task 4
audit maps them to real danger tags. "Exposes" always means "raises the odds", never "certain death".

| Class | Fixed trait | Random pool (1–2 drawn) |
|---|---|---|
| Botanist | **Green Thumb**: guards plants, fungal, spores | Hay Fever (exposes pollen) · Talks to Plants (guards forest; diary only flavour otherwise) · Forager (guards food shortages) · Homesick (risk 1.3) |
| Scientist | **Trained Eye**: guards strange life, anomalies | Hasty for Science (exposes alien life, tenants) · Meticulous Notes (risk 0.5) · Sample Hoarder (exposes toxic) · Night Owl (guards dark, tidally-locked night) |
| Planetcracker | **Rock Sense**: guards quakes, tremors, sinkholes | Blast Happy (exposes rockfalls, cave-ins, crystal shards) · Digs Too Deep (exposes buried things, hollow worlds, tenants) · Core Sampler (guards volcanic vents, geysers) · Hard Hat (risk 0.6) |
| Explorer | **Old Hand**: guards caves, canyons, highlands terrain | Wanderlust (exposes far-from-dome dangers, beasts) · Map Hoarder (guards storms, getting lost) · Cautious (risk 0.6) · Stubborn (exposes cold) |
| Brightwell Rep | **Company Badge**: guards outpost, Brightwell dangers | Reads the Fine Print (guards contract/tenants dangers) · Soft Hands (exposes cold, heat) · Upbeat (risk 0.8) · Cuts Corners (exposes tech, dome faults) |
| Engineer *(new)* | **Handy**: guards tech, dome faults, salvage | Tinkerer (exposes machines that wake up) · Over-engineers (guards storms, quakes) · Insomniac (risk 1.2) · Steady Hands (risk 0.7) |
| Field Medic *(new)* | **First Aid**: guards toxic, disease, bites | Germophobe (guards spores) · Squeamish (exposes beasts, organic worlds) · Calm (risk 0.6) · Overworked (risk 1.3) |
| Diver *(new)* | **Strong Swimmer**: guards ocean, swamp, aquatic | Claustrophobic (exposes caves, hollow) · Cold-blooded (guards ice, frozen water) · Daydreamer (exposes reef creatures) · Seasoned (risk 0.7) |

Most random traits are a mild strength or a mild flaw, so most surveyors have a soft spot to plan
around. Each trait has a one-line plain description for the card ("Good with plants: vines, spores
and rot rarely beat you") and its own diary lines (Task 9).

## Global Constraints

- **A day already played never changes.** Before `charactersFrom`, `generateDay` ignores any
  surveyor and every legacy hash holds. Set `charactersFrom` to the deploy date, confirmed with the
  user, never earlier than today.
- **No new randomness in `decide()` or `threats()`.** Traits are pure tag checks plus a multiplier
  on an existing roll. A surveyor whose traits touch nothing on a planet leaves `fate` identical
  (deep-equal) to the no-surveyor fate. Trait diary lines draw only from a new `trait` fork.
- **Every round has 1–3 survivable planets, for every surveyor**, modifier days included. The
  generator checks it without a surveyor; the round check (design decision 4) keeps it for each
  surveyor. Planets never depend on the surveyor.
- **Odds, not certainties.** Traits move a harsh danger's death chance within
  `[MIN_RISK, MAX_RISK]` and never past it. A guard can't make a danger certain safety; an expose
  can't make it certain death. Only lethal dangers, `dooms` and two uncountered harsh dangers are
  certain, and those are the same for everyone.
- **Nothing before the pick gives the fate away.** The card shows traits in plain words. It never
  marks a planet as "good for you" or "bad for you", and PIP ignores the surveyor.
- **Shares are spoiler-free**: class name allowed, no trait outcomes, no planet.
- **Endless never touches daily stats.** The crew lives in `pp.endless` and lapses at midnight with
  the run. The all-time crew memorial (Task 8) is separate and holds endless surveyors only.
- **Storage never stops the game.** Corrupt crew data reads as "first surveyor of the run"; album
  snapshots of the surveyor are never regenerated.
- **Balance stays in range**: survival 35–50% per planet holds averaged over all surveyors and for
  each class on its own. Each trait changes the outcome of 3–15% of planets. Fix drift by tags and
  trait lists, not by widening tests.
- **Phone baseline 412 × 915**, no sideways scroll, Press Start ≥ 10px, taps ≥ 44px. Follow the
  `ps1-ui-style` skill for every screen and the portrait.

## Review Focus

- **Legacy days unchanged:** a date before `charactersFrom` hashes the same with and without a
  surveyor passed in. (Task 3, `legacy.test.js`.)
- **Inert surveyor:** for 500 planets, a surveyor whose tags match nothing gives a deep-equal fate.
  (Task 2.)
- **Guard vs aggravation:** a harsh danger that is both guarded by a trait and aggravated by another
  fragment. Rule: the guard wins (a trait is you, on the spot). Test both orders. (Task 2.)
- **Guard and expose on the same danger** (two traits disagree): the roll never gives one surveyor
  both traits for overlapping tags (they `clash`), and if content ever lets it happen, expose wins. (Tasks 1, 2.)
- **Misaligned surveyor, survivable planet:** the worst trait stack (two exposing traits plus
  Overworked) on a planet with a countered harsh danger dies at most `MAX_RISK` of the time over 2,000
  planets, and never on a planet with no harsh danger. The best stack on a planet with one
  uncountered harsh danger still dies at least `MIN_RISK` of the time. (Task 2.)
- **Planets unchanged by the surveyor:** `generateDay` gives identical planets (names, facts, PIP)
  whoever plays; only `fate` may differ. (Task 3.)
- **Win and lose always possible:** for every class and every possible trait set (about 80
  surveyors), every round over 120 dates and 60 endless rounds has 1–3 survivors after the round
  check. (Task 3.)
- **Monotonic alignment:** on the same planet, adding a guard never turns a life into a death, and
  adding an expose never turns a death into a life, before the round check. (Task 2.)
- **Round check is rare and fair:** it fires on ≤ 5% of rounds for any class, it only ever flips
  a planet whose fate came from a risk roll, and it flips the planet a reader would call "luckiest"
  or "unluckiest" (lowest or highest death chance). (Tasks 3, 4.)
- **Guarded double harsh:** two uncountered harsh dangers, one guarded: no longer certain death,
  now a roll on the other one. (Task 2.)
- **Endless death mid-run, then reload:** the next surveyor is the same after a reload, and the
  dead one isn't revived. (Task 5.)
- **A run saved before characters existed** (old `pp.endless` with no crew field) resumes with
  surveyor 0 and doesn't crash. (Task 5.)
- **Midnight during an endless run:** the crew resets with the run, as the tally does now. (Task 5.)
- **Reveal credits the trait**, not a fragment, when a trait saves or kills you, and the Incident
  Register text still reads correctly. (Tasks 2, 6.)
- **PIP ratings identical** with and without a surveyor. (Task 3.)

---

### Task 1: Class and trait data

**Files:**
- Create: `js/content/surveyors.js` (classes, traits, first names, surnames)
- Modify: `js/content/index.js` (export into `CONTENT.surveyors`, add `charactersFrom`)
- Test: `tests/core.test.js` (shape checks)

**Interfaces:**
- `CONTENT.surveyors = { classes: [{ id, name, fixed: traitId, pool: [traitId], look: {...} }], traits: { [id]: { name, blurb, guards?, exposes?, risk?, clashes?: [traitId], lines: {...} } } }`

- [ ] **Step 1: Tests.** Every class has a fixed trait and a pool of ≥ 3. Every trait id exists. A
  trait has at least one of `guards`, `exposes`, `risk`. No class's fixed trait appears in its pool.
  `clashes` is symmetric. Any two pool traits whose `guards` and `exposes` overlap must clash.
- [ ] **Step 2: Run** `bash scripts/test.sh core`. Expected: FAIL (no module).
- [ ] **Step 3: Write the data** from the table above, with placeholder tags.
- [ ] **Step 4: Run** again. Expected: PASS.

### Task 2: Traits in the fate engine

**Files:**
- Modify: `js/fate.js` (`threats`, `assessFate`, `decide`, `evaluateFate`)
- Test: `tests/core.test.js` or a new `tests/surveyor.test.js`

**Interfaces:**
- `evaluateFate(fragments, tags, rng, ctx, { ...opts, surveyor })`. `surveyor` is `{ traits: [traitRecord] }` or absent.
- `explain.saved` entries may carry `by: 'trait:<id>'`; `explain.worsened` may carry `by: 'trait:<id>'`; `explain.killedBy` stays a fragment id.
- `fate.odds`, only when a surveyor is passed: `{ chance, danger }`, the death chance the roll was
  compared against and the danger it was for, or `null` when the year was certain. The round check
  (Task 3) reads it. It is bookkeeping and never shown before the pick.
- `evaluateFate(..., { forceLuck: 'lucky' | 'unlucky' })`: rerun the year with the roll's result
  forced, for the round check. The diary is then built for the forced outcome.
- `assessFate` keeps ignoring the surveyor (it's PIP's view).

- [ ] **Step 1: Tests.**
  - Inert surveyor: 500 generated planets, fate with a surveyor whose tags match nothing is
    deep-equal to the fate without one.
  - Guard: a lone harsh `plants` danger with a Green Thumb surveyor → a roll at `GUARDED_RISK`:
    lives above it, dies below it, `explain.saved` credits `trait:green-thumb` when you live.
  - Guarded double harsh: two uncountered harsh dangers, one guarded, is a roll on the other one,
    not certain death.
  - Monotonic: over 2,000 planets, adding any guard never turns a life into a death, and adding any
    expose never turns a death into a life.
  - `forceLuck` flips only a fate with `odds`, and the diary for it ends on the right day and line.
  - Expose, uncountered: a lone harsh `spores` danger with Hay Fever dies when the roll is under
    `EXPOSED_RISK` and lives above it (`explain.luck` set either way, `worsened` crediting the trait).
  - Expose, countered: the same danger countered by an ally on the planet is still a roll at
    `EXPOSED_RISK` for Hay Fever, and safe for everyone else.
  - Clamp: no trait stack gives a death chance outside `[MIN_RISK, MAX_RISK]`, and a planet with no
    harsh danger is never touched.
  - Two uncountered, unguarded harsh dangers, or a lethal one, still kill everyone; `saves` and
    `dooms` are untouched by any trait.
  - Guard beats aggravation (an aggravated danger that's guarded becomes a `GUARDED_RISK` roll);
    expose beats guard (see Review Focus).
  - Risk: the roll compares the same `rng.next()` draw against the clamped chance.
- [ ] **Step 2: Run**, expect FAIL.
- [ ] **Step 3: Implement.** In `threats()`, sort each harsh danger (and each aggravated one) by the
  surveyor: exposed by a trait → a new `exposed` list; else guarded by a trait (and uncountered) →
  a new `guarded` list; else as now. (A guard and an expose from two traits can't meet, see Task 1's
  clash rule.) In `decide()`, the lone-harsh check becomes: the risky dangers are the lone
  remaining uncountered harsh one (at `harshRisk`), every exposed one (at `EXPOSED_RISK`) and every
  guarded one (at `GUARDED_RISK`); take the highest, scale by the traits' `risk`, clamp to
  `[MIN_RISK, MAX_RISK]`, compare with the existing `riskRoll`. Two or more uncountered harsh
  dangers still kill, but exposed and guarded ones don't count toward that "two". Record
  `fate.odds`. Credit traits in `explain`. No new `rng` calls in `decide`. `GUARDED_RISK`,
  `EXPOSED_RISK`, `MIN_RISK` and `MAX_RISK` live in `js/content/index.js` beside `harshRisk`.
- [ ] **Step 4: Run** `bash scripts/test.sh`. Expected: PASS, legacy included (no surveyor passed yet).

### Task 3: Rolling the surveyor, and fates for them

**Files:**
- Create: `js/surveyor.js` (`dailySurveyor(dateKey)`, `crewSurveyor(runId, n)`, `rollSurveyor(seed)`)
- Modify: `js/generator.js` (`generatePlanet`, `generateDay`), `js/names.js` if the name maker is shared
- Test: `tests/gen.test.js`, `tests/legacy.test.js`, `tests/balance.test.js`

**Interfaces:**
- `rollSurveyor(seed, content) → { seed, classId, name, traits: [fixed, ...random], look }`.
  Draws class on `seed`, traits on `fork('traits')`, name on `fork('name')`, look on `fork('look')`.
- `dailySurveyor(dateKey)` uses seed `${dateKey}#surveyor`, returns null before `charactersFrom`.
- `crewSurveyor(runId, n)` uses `endless:${runId}#crew:${n}`, null before `charactersFrom`.
- `generateDay(seedKey, base, { surveyor })`: generates and rerolls exactly as now (no surveyor),
  then re-evaluates each planet's `fate` with the surveyor, from the same seeded fate stream the
  planet already used. Ignored on legacy rounds. PIP gets nothing new.
- `fateFor(planet, surveyor)` (in `js/generator.js`): the same re-evaluation for one planet, used
  by `generateDay`, `review.html` and the balance tests. `rng.fork(label)` seeds from the base seed only
  (`js/rng.js:53`), so `createRng(key).fork('fate')` rebuilds the planet's fate stream exactly. Keep
  the planet's key (`<seedKey>#<slot>.<reroll>`) on the planet to do it.
- `checkRound(planets, baseline)` (in `js/generator.js`): the round check from design decision 4,
  run by `generateDay` after `fateFor`. `baseline` is the no-surveyor survived flags. Zero
  survivors: the baseline survivor with the lowest `odds.chance` gets `forceLuck: 'lucky'`. Four:
  the baseline death with the highest `odds.chance` gets `forceLuck: 'unlucky'`. Ties go to the
  lower slot. Draws nothing.

- [ ] **Step 1: Tests.**
  - Same date → same surveyor; the 8 classes each appear over 200 dates (roughly even).
  - No surveyor holds two clashing traits; random traits never repeat the fixed one.
  - Legacy: for pinned legacy dates, hash with `{ surveyor: anything }` equals the pinned hash.
  - Planets identical whoever plays: with each class forced in, everything but `fate` deep-equals
    the no-surveyor planet.
  - 1–3 survivors for every class and every trait set (about 80 surveyors), over 120 dates and 60
    endless rounds, modifier days included.
  - Round check: a hand-built round where every planet dies for the surveyor flips the right one
    to lucky; one where all survive flips the right one to unlucky; it never flips a planet without
    `odds`; it never fires on a round already at 1–3.
  - PIP stars identical with and without a surveyor.
- [ ] **Step 2: Run**, expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bash scripts/test.sh` and `bash scripts/test.sh legacy`. Expected: PASS.

### Task 4: Tag audit and balance

The traits only matter if dangers carry the tags they name. Today danger tags are uneven.

**Files:**
- Modify: `js/content/surveyors.js` (final tag lists), danger fragments in `js/content/*.js` and
  packs (add tags only, in a `fresh` way: see below)
- Test: `tests/balance.test.js`

- [ ] **Step 1: Print a report** (a dev-only test or `samples.sh` mode): for each trait, how many
  harsh dangers it touches and the share of planets whose outcome it flips.
- [ ] **Step 2: Fix tags.** Adding a tag to a fragment can change generation (tags feed rules and
  bonds). So trait matching uses a **separate field**, `kind: ['plants', ...]`, on danger fragments,
  read only by trait checks. It never feeds `allTags`, rules or bonds, so no planet changes. *(My
  call; confirm with legacy tests.)*
- [ ] **Step 2b: Seismic content.** Quakes, tremors, sinkholes and mining appear in only about 15
  places today. If Rock Sense can't reach its home-worlds target, add a small batch of seismic
  harsh dangers as a `freshPack` (so old days don't change), written with the
  `writing-planet-content` skill.
- [ ] **Step 3: Balance tests.** Survival 35–50% averaged over all surveyors, and for each class
  alone. Each trait flips 3–15% of planets. Each class's survival on its "home" worlds is at least 10
  points above its average (so the fixed trait is worth planning around). Per class, the round
  check fires on ≤ 5% of rounds (if it fires more, the odds players plan around aren't real). Tune
  `GUARDED_RISK`, `EXPOSED_RISK`, the clamp and trait lists, not the limits.
- [ ] **Step 4: Run** `bash scripts/test.sh` and quote the metrics.

### Task 5: Game flow, storage and the endless crew

**Files:**
- Modify: `js/game.js` (`startDaily`, `startEndless`, `nextEndlessRound`, `commitPick`),
  `js/storage.js` (`saveEndless` crew fields, history `as`, register `as`), `js/album.js` (snapshot)
- Test: `tests/game.test.js`, `tests/state.test.js`

**Interfaces:**
- Daily round: `{ ..., surveyor }`. History entry gains `as: classId`.
- Endless run: `{ ..., crew: { n, rounds, survived, known: [traitId] } , surveyor }`. On a death,
  `nextEndlessRound` advances to `crew.n + 1` with a fresh tally for the new surveyor; the run tally
  carries on as now. The fallen surveyor goes to the crew memorial (Task 8).
- `commitPick` returns `{ ..., surveyorChanged: boolean, newTraits: [traitId] }`.

- [ ] **Step 1: Tests** for each Review Focus item about endless (death then reload, old saved run
  without `crew`, midnight reset) and for the history/register `as` field.
- [ ] **Step 2: Run**, expect FAIL. **Step 3: Implement.** **Step 4: Run** all tests.

### Task 6: Trait discovery in endless

Endless surveyors show their fixed trait; random traits show as `???` until they matter: the first
time one saves you, raises a danger against you, or shows in a diary on your pick. Then it stays
shown for that surveyor and in the crew memorial. Daily shows all traits, because the daily is about
planning.

- [ ] Tests: a trait is learned only from the picked planet's fate; reload keeps it learned; daily
  never hides traits. Implement in `commitPick` (`newTraits`) and `pp.endless.crew.known`.

### Task 7: The portrait renderer

**Files:**
- Create: `js/render/surveyor.js`
- Test: `tests/render.test.js`

Reuse the approach in `js/render/ships.js`: a tiny software rasterizer, convex parts, flat shading,
ordered dithering, a low-res canvas scaled up with hard pixel edges.

- [ ] A bust of about 120–200 triangles: head, helmet ring or visor, shoulders, and one class prop
  (Botanist: seedling in a jar on a strap; Scientist: goggles and clipboard; Planetcracker: hard hat with a
  lamp and a pickaxe; Explorer: wide-brim hat; Brightwell Rep: tie, badge, big grin; Engineer: welding
  visor and wrench; Field Medic: cross armband; Diver: bubble helmet).
- [ ] Look variety from `look`: skin tone from a fixed set, suit colour, hair or none, prop colour.
- [ ] Slow turn on the pick screen; still when motion is off. A plain still for the record and album.
- [ ] Tests: deterministic pixels for a fixed look; draws without WebGL; no draw from game RNG.
- [ ] Screenshots on the phone baseline, read against `ps1-ui-style` (`bash scripts/shot.sh`).

### Task 8: UI

**Files:**
- Modify: `js/ui/app.js` (pick screen header, journey, reveal), `js/ui/detail.js` (record block),
  `js/ui/album.js` (crew tab), `js/ui/help.js`, `js/share.js`, `css/`
- Test: `tests/ui.test.js`

- [ ] **Pick screen:** a surveyor strip above the planets: portrait, `NAME · CLASS`, traits as chips
  with their one-line blurb on tap. Endless adds `YEAR {n}` for the surveyor and their own lived count.
- [ ] **Reveal and planet record:** a "Surveyor" block: portrait still, name, class, traits. When a
  trait decided the year, the Why panel says so in one line ("Your Green Thumb saw off the strangler vines").
- [ ] **Endless death:** after the reveal, a short handover card: "{Name} is listed as missing.
  Brightwell sends {New name}, {Class}." Then the next round.
- [ ] **Records → Crew tab**: past endless surveyors: portrait, name, class,
  years lived, traits learned, what got them. Endless only, own picks only.
- [ ] **Share:** daily share gains `as the {Class}`. Nothing else.
- [ ] **Help:** one page on surveyors and traits.
- [ ] UI tests for each screen; screenshots read on the phone baseline.

### Task 9: Trait diary lines

Use the `writing-planet-content` skill. Each trait gets: a `guard` line (how you saw it off), an
`expose` line (how it got you), and 2–3 quiet-day lines that sound like that person. Trait lines draw
from the `trait` fork only. A quiet-day trait line takes one of the `MAX_GENERIC` slots, never adds
an entry.

- [ ] Lint: trait lines obey the same rules as other diary lines; add trait-specific checks if the
  review finds patterns.
- [ ] Self-review per the workflow skill: `bash scripts/samples.sh` with a surveyor forced in, read
  every diary, fix, repeat.

### Task 10: Docs and review round

- [ ] `docs/DEVELOPMENT.md`: surveyors, trait checks, streams, `charactersFrom`, the `kind` field.
- [ ] `README.md` features.
- [ ] Review round in `review.html`: add a `surveyor=` parameter, pick samples where a trait saved
  and where one killed. Hand over the link with the judgment calls.

---

## Decided with the user (2026-12-19)

1. **Hidden traits in endless:** yes. Fixed trait shown, random traits `???` until they matter.
   Daily shows everything. (Task 6.)
2. **Classes:** Engineer, Field Medic and Diver join the user's five.
3. **Endless sharing and misaligned surveyors:** a planet must stay survivable for a completely
   misaligned surveyor (a Botanist on an artificial world), just harder. So planets never depend on
   the surveyor (rounds stay shared), and traits only move odds: a flaw never makes death certain,
   a strength never makes safety certain. Follow-up: you must always be able to win or lose, whoever
   you are, just more or less likely. So 1–3 survivors holds for every surveyor in every round,
   enforced by the round check, and never 0 or 4. (Design decisions 2 and 4, Tasks 2 and 3.)
4. **Daily share:** adds "as the {Class}".
5. **Crew memorial:** ships with the feature. (Task 8.)
6. **Trait strength:** harsh dangers only, never lethal ones or twists.
