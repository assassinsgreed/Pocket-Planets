# Abstract worlds and more variety

Date: 2026-12-18
Status: agreed in conversation; written up for review

## Intent

Make the game stranger and more fun to come back to. Two halves:

1. **Abstract worlds:** about one planet in ten is not a ball of rock at all: a paper
   planet, a Möbius strip, small moons joined by railway, an open sky with flying giants.
   The strangeness is in the planet's *shape*, so each is drawn as that shape, not as a
   sphere wearing a texture.
2. **More variety on ordinary planets,** which are nine in ten of what players see. Today
   every world and quirk has exactly one diary line and every world one story, so a third
   visit to the glass dunes reads the same as the first.

## Decided with the user

- **Approach A, planet shapes.** A world can name a shape; each shape has its own low-poly
  model, drawn with the existing PS1 look (vertex wobble, dithering, lighting). Rejected:
  spheres in disguise (textures/props on a ball: can't show a Möbius strip or a moon
  cluster) and hand-drawn sprites (flat next to the spinning 3D planets).
- **Six shapes:** paper, Möbius strip, railway moons, open sky with flying giants, cube, shell
  (a hollow sphere broken open with a tiny sun inside). Cube and shell were Claude's
  suggestions; the user accepted the list.
- **About 1 planet in 10 is abstract.**
- **Abstract worlds have their own curated rules ("closed").** Some combinations make no
  sense (a paper planet with volcanoes). An abstract world takes only content written for
  it, plus a small set of fragments marked as fitting anywhere. Ordinary content never
  lands on an abstract world by accident.
- **Ordinary planets get added variety too**, in the existing surreal-but-concrete voice:
  - alternate diary lines (2–3 per world, alternates for common quirks);
  - a second story for most worlds that have one;
  - about 12 new world types, stranger than today's, with 3–4 new surface patterns;
  - about 60 new quirks, 10 skies, 10 lifeforms, 10 twists;
  - more arrival and quiet-day lines;
  - 2–3 new daily modifiers, one of them **Abstract Week**.
- **Three stages, each shippable:** (1) shape system with one test world, (2) abstract content
  pack, (3) variety pass on ordinary planets. Stage 3 doesn't depend on 1–2.
- **The user reviews the looks and stories of the abstract worlds** once they're done, in
  `review.html` as usual (not a Claude artifact). Each stage ends with a review round.

## Goals, non-goals, anti-goals

- Goals: abstract worlds that look like what they are at 128 px; stories that only make
  sense on that world; familiar worlds that read differently on repeat visits.
- Non-goals: changing the fate rules, PIP, the Codex, lore seasons, or the UI layout.
  Abstract worlds are not a new collection (rares already are one).
- Anti-goals (a failure even if it works):
  - an abstract world whose facts don't bear on its outcome ("random facts" feel generated,
    see the user's content direction);
  - incoherent combinations (paper + lava, rails + ocean floor);
  - a day already played changing under a player;
  - a phone layout or frame rate made worse by the new models.

## Constraints from the existing game

- Every content rule in `docs/DEVELOPMENT.md` holds: `text` ≤ 90 chars, dangers have omens,
  `death` names the killer alone, `escape`/`aftermath`/`aggravates` for connected dangers,
  clues on every twist that can kill, hidden harmless quirks written as discoveries.
- Content direction from the user's playtest: facts bear on the outcome; diaries don't
  restate the card; deaths are set up (calm → dangerous → dead); earlier events feed later
  ones; premises play out.
- The rendering is one shared WebGL1 context drawing into a 128 px canvas, with a software
  fallback (`js/render/soft.js`) that also draws every album thumbnail. Both must draw every
  shape.
- Balance tests: overall survival and PIP top-pick 52–62% must stay in range.
- Phones: 412 × 915 baseline, no horizontal overflow.

## Design

### Stage 1: shapes

- `visual.shape` names the body: `'sphere'` (default when absent) or one of the six. It is
  set by the world fragment's `visual`, like `pattern` today, so album snapshots (which store
  `visual`) keep it.
- Each shape is a procedurally built low-poly mesh with **its own normals**. The current
  vertex shader lights by `normalize(uRot * aPos)`, which is only right for a sphere; shapes
  must light by their real normals. Spheres must render exactly as today.
- Each shape maps the planet's surface texture in its own way (paper: the pattern as printed
  paper with fold lines; Möbius: along the band; railway moons: each moon a small textured
  sphere, rails as thin dark geometry; open sky: cloud masses, giants as moving props; cube:
  one texture per face; shell: outside textured, inside darker, a small emissive sun within).
- Shapes may carry their own moving parts (the train going round, giants flapping between
  clouds) as part of the shape, not as story props.
- What a shape doesn't support it skips silently: existing story props/painted features,
  the split-planet crack, rings and moons only where they make sense (builder decides per
  shape; at minimum spheres keep all of them).
- The software renderer draws shapes as flat- or Gouraud-shaded triangles with the same
  ordered dithering. It already rasterises prop triangles, so it reuses that path. A
  thumbnail must read as the same shape as the WebGL view.
- Shapes fit the same bounds as a sphere (including the solar map's orbit sizes and ship
  obstacles), so no layout changes. A shape that's longer than it is wide scales down to fit.
- Stage 1 ships one test abstract world (paper, likely) end to end: generator, both renderers,
  album, map, list, and a review page, behind the start date below.

### Stage 2: abstract worlds

- **Frequency.** Each planet makes one seeded roll (`<seedKey>#<slot>#abstract`, separate
  from the pick stream) against `content.abstractChance` (0.1). If it hits, its world is
  drawn from the abstract worlds instead of the ordinary ones. The roll belongs to the slot,
  not the reroll, so the 1–3-survivors fix keeps a slot abstract or ordinary. The rare world's
  slot is never abstract. Four distinct worlds a day still holds.
- **Closed rule.** Every abstract world carries the tag `abstract` plus its own tag (`paper`,
  `mobius`, `railway`, `skyworld`, `cube`, `shell`). On a planet tagged `abstract`, a
  fragment may join only if it `requires`/`requiresAny` one of that planet's abstract tags, or
  is marked `anywhere: true`. Fragments written for an abstract world require its tag, so
  they never reach ordinary planets.
- **`anywhere: true`** goes on a short, hand-checked list: Brightwell paperwork and
  supply jokes, some lore fragments, a few skies and twists that don't assume ground, water
  or air.
- **Per abstract world,** enough to vary from visit to visit and to give a real fate:
  - the world, with a story (2 alternatives) and alternate diary lines;
  - 3+ skies;
  - 8+ quirks, including counters, two or more dangers with full omen/escape/aftermath/
    aggravates, and discoveries;
  - 3+ lifeforms;
  - 3+ twists with clues;
  - surveyor nicknames (`names.byTag`);
  - pitches for the brochure.

  Dangers are native to the world: paper fears damp, fire, wind and being folded; the
  railway, timetables and derailment; the sky world, falling and giant migrations.
- **Abstract Week** modifier raises `abstractChance` for that round (around 1 in 3).
- **Balance:** each abstract world survived on 15–85% of seeds (as the rares test does);
  abstract planets overall within a few points of the general survival rate; the PIP metric
  stays in range.
- **Review:** `review.html?abstract=1` shows every abstract world, live-rendered and as its
  album thumbnail, with several seeds' cards and diaries, and the usual "Copy all feedback"
  button. `?debugAbstract=<world id>` (localhost) puts it in slot I.

### Stage 3: variety on ordinary planets

- `log` may be a string or a list of alternatives; one is picked per visit from the diary's
  own random stream. A hidden quirk's alternatives are all written as discoveries.
- A world may have `stories: [[…], […]]` (alternatives) alongside or instead of `story`.
- New worlds, patterns, quirks, skies, lifeforms, twists, arrival and quiet-day lines and
  2 modifiers besides Abstract Week, in the existing packs or a new one, per the numbers
  above.
- New theme tags get phrases in `THEMES` in `js/codex.js`.

### Days already played never change

Adding to a weighted pool, or giving a fragment alternative lines, changes every planet
generated from it, including today's round mid-day. As with `rareFrom`, every stage ships
with a start date (the deploy date): `abstractFrom` for abstract worlds, and a `from` date on
new fragments and on new alternative lines. A round whose seed date is before it generates
exactly as before. A test pins a few pre-launch days' planets and diaries to prove it.

## Release (settled after the builder check)

The user asked for the whole thing built in one go and reviewed at the end. So the three
stages are built in order but **released together**, after the user's review, on one start
date (`newFrom` in `js/content/index.js`, set to the deploy date). Nothing is pushed to
`main` (which deploys) before that review, so review fixes never change a played day.
Abstract worlds go live only once all six exist. If every abstract world is already used in
a round, the slot falls back to an ordinary world.

## Calls Claude made (check these)

- The `abstract` tag plus a per-shape tag, and the `anywhere: true` marker, as the
  mechanism for the closed rule.
- The abstract roll is per slot and survives the survivor-fix reroll; never on the rare slot.
- Abstract Week at about 1 in 3.
- Start dates per stage, so played days never change.
- Paper as the stage 1 test world.
- Abstract worlds may link to lore but aren't required to.
- Abstract deaths join the Incident Register automatically (it catalogues every killer), and
  the Codex picks up their themes.

## Left to the builder

- Mesh construction, triangle budgets and texture mapping for each shape, within the
  phone frame-rate and 128 px constraints.
- How the shader gets real normals (attribute already exists for props).
- Which existing props/features/rings/moons each shape supports.
- Exact `from`-date plumbing, and where new content files live.
- Test coverage, following the existing test files.
