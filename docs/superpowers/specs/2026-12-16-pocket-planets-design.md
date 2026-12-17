# Pocket Planets: design

Date: 2026-12-16
Status: draft, awaiting approval

## Intent

Each day, a small static website shows four planets. You see only what they
look like and pick one to live on for a year. Once you commit, every planet's
card opens to show its strange details and whether you survived. The format is
inspired by HelmetSimulations' "which planet would you survive on" shorts. The
fun is in the surreal, alien details that nothing on Earth has. It's built to
share with friends: everyone who visits on the same date gets the same four
planets, so they can compare picks and argue about them.

The player is a surveyor on a one-year contract with a cheerful, cost-cutting
relocation company that sends them to a new world each day. Many planets connect to that
company and to a few other recurring threads, so the lore builds up over days
of play.

## Goals

- **Same four planets for everyone on a given date.** The planets are worked
  out from the date. No server.
- **Effectively endless variety.** Planets are put together by code from a
  large handwritten library of pieces. Over months of daily play, repeats
  should be hard to spot. The target is well past 1,000 distinct planets, and
  the real number of combinations is in the billions.
- **Writing that's surreal and alien.** Every planet reads like a short,
  punchy pitch full of odd specifics, not a list of stats. The appeal is in the
  details that don't happen on Earth.
- **Only the picture before you choose.** No name, description or stats
  until you've committed.
- **A full reveal after you pick.** First your own fate. Then, whether you
  survived or died, you can open each of the other three planets and read
  their full details and what would have happened to you there.
- **Connected lore.** A central corporation and a few recurring threads run
  through the content, so details on different planets refer to each other
  and add up to a bigger story over time.
- **Personal history.** Survival rate over time, current streak, best streak
  and a strip of recent days, stored in the browser.
- **Endless mode.** After (or instead of) the daily pick, you can keep
  playing fresh groups of four, as many as you like. It doesn't touch daily
  stats or streaks. It shows only a running "survived X of Y" for the
  current run, which resets when you leave. *(Added at the user's request.)*
- **Easy to share.** A button copies a short emoji result to paste into a
  group chat.

## Non-goals

- Global vote percentages, accounts, a backend, or syncing between devices.
- Playing past days, or an archive. Could come later, not in version 1.
- Mobile app packaging. The page should work on phones, but it's a website.

## Anti-goals (failures even if it technically works)

- **Planets that read like Earth with the dials turned.** "Hot desert, 1.2g"
  is a failure. "The dunes migrate north every night, singing, and they get
  upset if you stand in their path" is the target.
- **Contradictions.** Frozen oceans next to boiling seas on the same planet,
  or a breathable atmosphere and a vacuum both described as true.
- **Deaths that feel arbitrary every time.** Some fates should be readable
  from the picture (glowing cracks, a ring of debris on a collision course),
  and some should be twists you couldn't have guessed. If it's never readable,
  it's just a coin flip.
- **Copying HelmetSimulations.** No reusing their planets, text, names, look,
  or their corporation and its lore. The format, and the idea of a corporation
  tying planets together, are the inspiration. Every name and story here is
  original.
- **Lore that crowds out the planets.** The lore is seasoning. Most of each
  card is still the strange planet itself.
- **The same planets showing up every day.** Each day should feel fresh.

## Approaches considered

1. **A handwritten set of about 60 planets.** The strongest writing per
   planet, but repeats become obvious within weeks. Rejected: the user wants
   about 1,000 or more planets so repetition isn't noticeable.
2. **Fully generated from numeric traits** (temperature, gravity and so on,
   with text from templates). Endless variety, but the writing comes out
   generic and the visual rules are quickly learned. Rejected: it fails the
   "surreal and alien" goal.
3. **Generated combinations of handwritten pieces (chosen).** A library of a
   few hundred handwritten fragments (world types, skies, quirks, lifeforms,
   twists), each with its own flavour text, rules about what it can be
   combined with, its effect on survival, and visual hints. A planet combines
   several fragments, picked by a random generator seeded with the date. This
   gives endless combinations while every sentence a player reads was written
   by hand. The user chose this direction ("built algorithmically based on the
   date... fun flavor text").

## How it works

### Seeding from the date

- The seed is the player's **local** calendar date (`YYYY-MM-DD`), like
  Wordle. Friends in the same time zone see the same planets. *(My call. The
  other option is UTC, so everyone worldwide flips at the same moment. That
  matters less for a friends group.)*
- A string hash of the date, plus the slot number 0 to 3, seeds a small
  deterministic random generator (for example mulberry32). Each planet slot
  has its own seed, so a planet is fully decided by (date, slot).
- The date is read once when the page loads. A session that runs past
  midnight keeps that day's planets until the page is reloaded.
- A "Day #N" number counts from a fixed launch date, for the share text.
- **Endless mode** uses the same generator with the seed string
  `endless:<date>:<round>`, so every round is a new group of four with the
  same 1-to-3-survivors rule, and everyone playing endless on the same day
  gets the same sequence of rounds.

### Planet anatomy

Each planet is put together from fragment categories. The counts are content
targets for version 1:

| Category | Per planet | Library size (v1 target) | Examples of the flavour |
|---|---|---|---|
| World type | 1 | ~30 | glass dunes, a sea with no floor, a fungal crust over a hollow core, a planet-sized coral |
| Sky / atmosphere | 1 | ~30 | breathable but tastes of pennies, so dense you can swim through it, a sky that's the wrong colour at noon |
| Quirks | 2–3 | 250+ | rain falls upward at dusk, gravity halves on one hemisphere, shadows arrive a few seconds late |
| Lifeforms | 0–1 | 120+ | grazing herds of floating jellies, a single forest that is one curious organism |
| Twist | 0–1 | 100+ | the "moon" is an egg, the oceans drain every 200 days |
| Name | 1 | syllable generator | made-up names like "Vessaroth-4" or "Ulm" |

Each fragment record holds:

- **Text:** one or two sentences written in the playful voice. Templates can
  fill in seeded numbers or words (`{n} hours`, `{colour}`).
- **Tags:** what the fragment establishes (`frozen`, `no-surface-water`,
  `breathable`, `underground-shelter`…).
- **Requires / excludes:** tag rules that stop contradictory combinations.
  The generator rerolls a fragment, in a seeded and deterministic way, if it
  conflicts.
- **Trait tags** describe what a fragment *is* (`aquatic`, `airborne`,
  `plants`, `ice`, `heat`, `weather`, `ground`, `desert`…). Planet-wide
  **theme rules** forbid whole classes of combination: no aquatic life on a
  lava world, nothing airborne in a vacuum, no ice on scorching worlds, no
  ground-dwellers on a gas giant. *(Added at the user's request: "a planet
  covered in volcanoes can't have aquatic life".)*
- **Theme affinity:** fragments written for a specific environment get a
  weight boost when they fit, so a volcanic world collects volcanic details
  and feels like one place.
- **Survival effect:** see Fate below.
- **Lore link (optional):** the lore thread and Codex entry it belongs to.
  See Connected lore below.
- **Visual hints (optional):** palette changes, surface pattern, clouds,
  rings, moons, glow. Not every fragment has one, and a few are decoys that
  look alarming but are harmless.

Order within a reveal card: name and a one-line stat strip (day length,
gravity, surface temperature, all seeded and consistent with the tags), then
the world type, sky, quirks, lifeform and twist as short bullets, then the
verdict.

### Fate

- Each fragment has a **danger** value: `safe`, `harsh` or `lethal`. It may
  also list **counters** (tags that make it survivable) and **provides**
  (tags that counter other fragments). Example: lethal "surface radiation at
  noon", countered by `underground-shelter`, which a "honeycombed with warm
  caves" quirk provides.
- **Verdict:** any lethal fragment left uncountered means you die. Two or more
  uncountered harsh fragments also means you die. Otherwise you survive.
- **Twists can flip the verdict either way.** A deadly-looking planet turns out
  survivable, or a paradise turns out to be a trap. Twists are where the
  "you couldn't have guessed" moments come from.
- **The day and cause of death** come from the fragment that killed you. Each
  lethal or harsh fragment has a timing window (for example "day 1–3",
  "day 120–200, when the season turns") and a death line: *"Day 147: the
  dunes finally noticed you."*
- **A survival line** for wins, chosen from the planet's fragments: *"Day
  365: you've learned to sleep through the singing."*
- **Daily mix:** every day has at least 1 and at most 3 survivable planets.
  If a seeded set breaks this, slots are rerolled deterministically (the slot
  seed plus a reroll counter) until it holds.

### Connected lore

An original setting ties the planets together, the way a recurring
corporation does in the shorts. All names below are *working names (my
call)*, open to change:

- **Brightwell Interstellar, the central corporation.** A relentlessly
  upbeat relocation company. It surveys planets for future settlement by
  hiring people (the player included) on one-year contracts to live on a
  world and see if they survive it ("Every world is home if you're brave
  enough!"). It cuts corners everywhere:
  cheap survey drones, generous liability waivers, branded gear that half
  works (the SunnyDome™ habitat, NutriLoaf™ rations). Brightwell is in a lot
  of the content: abandoned Brightwell outposts, its terraforming accidents,
  recalled products, other surveyors' logs, and planets it sold twice.
- **PIP, Brightwell's survey AI.** It rates planets with a cheerful
  confidence that is often wrong. Its notes show up on reveal cards ("PIP
  rated this world ★★★★☆: 'cozy!'").
- **The Former Tenants.** A vanished precursor species. Their ruins, machines
  and leftover projects show up across many worlds. Some twists reveal a
  planet is one of their constructs, and collecting these pieces hints at
  where they went and why.
- **The Driftfolk.** Independent settlers who got to many worlds before
  Brightwell. Sometimes they help, sometimes they're a hazard. They have
  their own opinions of Brightwell.
- **A slow-burn mystery** whose pieces are spread across fragments. For
  example: why Brightwell needs so many surveyors, and what it does with the
  data from the ones who don't come back. Single fragments hint at it. The
  Codex is where the hints add up.

How it's built:

- Roughly **a third of planets** carry at least one lore-linked fragment, so
  the lore runs through the game without being on every card.
- **Brochure line:** each reveal card opens with Brightwell's glowing sales
  pitch for the planet, written from its fragments. The real details follow
  underneath, and the gap between the two is a running joke. *(My call: this
  appears only in the reveal, never before you pick.)*
- **Codex:** a lore log that unlocks an entry the first time any of the four
  revealed planets includes a lore-linked fragment. You don't have to have
  picked it. Entries are grouped by thread ("Brightwell Interstellar 7/22")
  and stored in the browser with your history. Some threads unlock in order,
  so the mystery comes out a piece at a time. *(My call: it's how connected
  lore pays off for daily players. It can be cut if you'd rather the lore
  stay only on the planet cards.)*
- Version 1 content target: the 4 threads above, about 40 Codex entries, and
  about 80 of the library's fragments lore-linked.

### Visuals

**Art direction: fuzzy, late-90s PS1 look, for both the planets and the
text.** The user asked for this. It fits the surreal mood: low-fi rendering
makes strange worlds feel stranger.

- Each planet is drawn on a `<canvas>`, generated from the same seed and its
  fragments' visual hints, with no image files. The parts are a base palette
  from the world type, a surface texture made from seeded noise (continents,
  bands, cracks, craters, facets, spots), an optional cloud layer, rings,
  small moons, and glowing features.
- **The PS1 signature, all on the planets:**
  - A **low-poly sphere**, a visibly faceted mesh, drawn with plain WebGL (no
    library) into a **tiny render target**, about 128×128. That image is
    scaled up with nearest-neighbour filtering (`image-rendering:
    pixelated`), so the pixels are chunky.
  - **Vertex wobble**: vertex positions snap to a coarse grid, so the mesh
    jitters slightly as it turns.
  - **Warped textures** (no perspective correction) and a **low-resolution
    texture** (about 64×32), so the surface swims a little.
  - **Reduced colour depth with ordered (Bayer) dithering**, about 15-bit
    colour, so gradients band and dither instead of blending smoothly.
  - Simple flat lighting with a hard terminator. Glow and atmosphere come from
    a second, slightly larger additive shell, not a soft bloom.
- It turns slowly, so the page feels alive. Lighting is the same on every
  card.
- **Text and UI in the same style:**
  - A **bitmap pixel font**, one bundled font file under an open licence such
    as the OFL. It's drawn at whole-number sizes with no anti-aliasing tricks.
  - A soft **"fuzz" over the whole page**: a CSS overlay with faint scanlines,
    a little grain, and a slight blur or colour fringe on text, like a CRT or
    composite-video signal. It must stay **easy to read**, because the reveal
    text is the payoff. If they conflict, the fuzz gets turned down, not the
    readability.
  - Menu-style UI: chunky boxed panels with bevelled edges, a blinking cursor
    on the selected planet, and text typing out character by character during
    the reveal (skippable with a click).
  - A dark starfield background, itself low-res and dithered.
- A setting to turn off motion and the fuzz overlay, honouring
  `prefers-reduced-motion`.
- **Fallback:** if WebGL isn't available, the same planet is drawn into the
  same tiny canvas with plain 2D drawing, without the mesh wobble.
- Before you pick, the cards show **only the planet**, labelled I, II, III and
  IV. Names appear only in the reveal. *(My call: a name like "Scorchmaw"
  would give the fate away.)*

### Page flow

```
   POCKET PLANETS · Day #42
   Brightwell Interstellar thanks you for your service!
   Pick a planet. Survive a year. Tell us if it's livable.

     I             II            III           IV
   ( ◐ )         (≈◯≈)         ( ● )         ( ◍ )
   [Live here]   [Live here]   [Live here]   [Live here]

 ──────────────────────────────────────────────────────
 Survival 64% · Streak 3 · Best 7      ✅✅❌✅✅❌✅
```

1. **Pick screen:** four planets and a "Live here" button on each. A confirm
   step ("Commit to a year on planet II?") prevents misclicks.
2. **Your fate:** your planet's full card opens: brochure line, details, and
   the verdict with its day line ("Day 147: …" or "Day 365: …").
3. **The other three:** whether you survived or died, you can then open each
   of the other planets (tabs or arrows under your card) and read its full
   details and what would have happened to you there, so you see what you
   dodged or missed. Your pick stays highlighted. Any Codex entries unlocked
   today are flagged ("New Codex entry: Brightwell Outpost 12").
4. **Done:** stats are updated, the Share button appears, and a countdown to
   tomorrow's planets is shown. Coming back the same day shows the reveal
   again (all four planets still browsable), with no replay.

### Endless mode

- An "Endless" button in the header, and on the done screen, starts a run.
  Each round works like the daily: pick screen, confirm, your fate, then
  browse the other three. A "Next planets →" button deals the next group.
- A small counter shows "Run: survived 4 of 6". Today's run is saved as
  you play (round, tally, and the pick on the current round), so reloading,
  or going back to the daily and returning, picks up where you left off. If
  you were in endless mode when you reloaded, the page opens there. Runs are
  seeded by the date, so every player sees the same sequence of rounds that
  day. At midnight the saved run lapses and the next run starts from round 1
  of the new day's sequence. *(No streaks, as asked. Runs were originally
  not saved; that changed after a refresh lost a player's run.)*
- Lore pieces seen in endless mode still unlock Codex entries. *(My call: it
  rewards exploring. Easy to turn off.)*
- "Back to daily" returns to today's planets or today's reveal.

### Stats and storage

- `localStorage` holds `{ "YYYY-MM-DD": { slot, survived, deathDay } }` for
  every day played, plus the list of unlocked Codex entry ids, settings
  (including which mode you were last in), and today's endless run position
  (`{ runId, round, tally, picked }`). Nothing else is stored, and planets are regenerated from the date whenever they're
  needed.
- Shown: games played, survival rate, current streak (consecutive survived
  days played), best streak, and a strip of the last 14 days (✅ / ❌ / blank
  for days not played).
- Clearing browser data wipes your history. That's accepted for a
  friends-only game.

### Share text

```
Pocket Planets #42 🪐
Picked II → ✅ survived 365 days
Streak 3 · 64% overall
https://<user>.github.io/pocket-planets/
```

On a loss: `❌ died on day 147`. Your pick is shown but not the cause, so
friends aren't spoiled.

### Tech

- Plain HTML, CSS and JavaScript ES modules, with raw WebGL1 for the planets.
  No build step and no dependencies apart from one bundled pixel-font file.
  Served from the repo root (or `/docs`) on GitHub Pages.
- The fragment library lives in its own content modules, separate from the
  engine, so adding a quirk means adding one record.
- Tests run in the browser: `tests.html` loads small ES-module test files
  through a tiny built-in runner and prints PASS/FAIL. It can be run headless
  from the command line with Edge or Chrome (`--headless --dump-dom` against
  a local `python -m http.server`), because Node isn't installed on the dev
  machine. The tests cover:
  - The same date always produces the same four planets.
  - Over 10,000 simulated dates: no tag contradictions, every day has 1 to 3
    survivors, and the overall survival rate is in a healthy range (target
    roughly 35–50% per planet).
  - Variety check: over 365 consecutive days, no two planets share the same
    world, sky and quirk combination, and no quirk shows up on more than a
    small share of days.
- A small dev page renders any date or seed, for writing and tuning content.

## Left to the builder

- The exact noise technique, colour palettes, mesh resolution and how strong
  the wobble, dither and fuzz are, within the PS1 direction above and "readable
  at about 200px on screen".
- The choice of pixel font (open licence) and the card and panel layout.
- Balancing danger values and the harsh-count threshold to hit the survival
  targets.
- Writing the fragment library and Codex entries, in the playful, surreal
  voice described above, keeping the lore threads consistent with each other.
  This is the bulk of the work. A short lore bible (one page per thread) is
  written first so the fragments agree.

## Calls I made (for review)

- Local date rather than UTC.
- Planets are labelled I to IV before you pick, with names hidden until the
  reveal.
- 1 to 3 survivable planets per day.
- One play per day, with no archive or past days in version 1.
- The share text hides the cause of death.
- Lore names: Brightwell Interstellar, PIP, the Former Tenants, the Driftfolk.
- A Brightwell brochure line on each reveal card.
- A Codex that collects lore entries across days.
