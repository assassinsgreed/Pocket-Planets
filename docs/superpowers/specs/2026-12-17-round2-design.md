# Round 2: usability, fairness, variety (2026-12-17)

Decided with the user after a review. Three work streams run in parallel (engine,
content, UI) and meet at the data contract below. Read `docs/DEVELOPMENT.md` first.

Out of scope: confirm-before-landing, loadouts, partial outcomes, endless with lives
(endless stays truly endless), "how others picked".

## Data contract (engine produces, UI consumes)

Planet object from `generatePlanet` / `generateDay` gains:

- `lines[i].danger`: `'harsh' | 'lethal'` on a line whose fragment is dangerous
  (`danger`, or `dooms` → `'lethal'`), else absent. The pick card colours by it.
- A twist may carry `clue` (≤ 90 chars): something odd you can notice before landing
  that hints at the twist without naming it. When the planet has a twist with a clue,
  `lines` gets `{ id: '<twist id>:clue', kind: 'clue', text }`, shown on the pick card
  (label `SIGN`). Every twist that can kill (or makes another danger deadly) must have
  a clue. The twist's own line stays hidden until after the pick, as now.
- `fate.explain = { killedBy, worsened, saved, luck }`, all in fragment ids (which are
  the `lines[i].id`s):
  - `killedBy`: id of the fragment that killed you, or `null`.
  - `worsened`: `[{ danger: id, by: id }]`: a fact (`by`) that aggravated a danger.
  - `saved`: `[{ danger: id, by: id }]`: a danger neutralised by a counter, with `by`
    the fragment that provides the counter tag (prefer one on the card).
  - `luck`: `'lucky'` (a lone harsh danger was survived on the risk roll), `'unlucky'`
    (killed by that roll), or `null`.
- `pip.stars` now means something (see PIP below). `pip.comment` unchanged.
- `modifier`: the round's daily modifier object `{ id, title, text }` or `null` (same
  on all four planets of a round). Also exported: `dayModifier(seedKey)` from
  `js/generator.js`.

## PIP (engine)

PIP is a geology AI: **it ignores lifeforms** (the LIFE line) and is otherwise right
about four times in five. Stars come from whether you would survive without the life
fragment: survivable → 4–5 stars, deadly → 2–3, with ~20% of planets flipped by noise.
Not a win button: add a balance metric "always pick PIP's top-rated planet (ties: lowest
slot)", which must land at 52–62% survival (base rate is ~43%). The Help pages
tell players about the lifeform blind spot.

## Daily modifiers (engine)

35% of rounds (daily and each endless round, seeded by the round's seed key) get one
modifier from `js/content/modifiers.js`. A modifier changes generation or odds, e.g.
a themed week (boost a set of world tags), Brightwell budget cuts (higher `harshRisk`),
a solar maximum (storm skies weighted up), a quiet sector (no life), a twist-heavy day.
10–14 modifiers, written in the game's voice (`title` ≤ 24 chars, `text` ≤ 90).
Every modifier day must still have 1–3 survivors; balance tests cover modifier days.

## New themes (content)

A new pack (or packs) for tech worlds, ancient ruins (tie into the Former Tenants lore),
crashed ships / wreck fields, and time oddities (loops, slow time, echoes). Worlds, skies,
quirks, life and twists, following every rule in DEVELOPMENT.md and the planet-content
direction: facts that matter to the outcome, deaths that are set up, premises that play
out, no letter-blob names. New twists need `clue`. Visuals: new world looks via existing
visual fields; at most one new low-poly prop (e.g. a wreck) in `js/render/features.js`.

## UI

- **Mobile baseline: Pixel 10 Pro, 412 × 915 CSS px.** No horizontal overflow anywhere.
  Headless Edge won't size a window below ~500px, so check phones with a page that
  loads the game in a 412 × 915 iframe.
- **Pick carousel ≤ 720px:** horizontal scroll-snap carousel of the four cards, with
  I–IV dot/tab indicators that track and jump. Desktop keeps the 2×2 grid.
- **Keys:** on the pick screen `1`–`4` move the cursor and focus that card's button
  (Enter picks). In the diary, Space/Enter anywhere (no modal open) and a tap anywhere
  on the diary panel advance it.
- **Danger colours** on pick-card facts by `lines[i].danger`, in the same colour
  language as the diary's tones (harsh = warning, lethal = danger). `clue` lines get
  their own subtle style.
- **Why it happened:** after the verdict, show `fate.explain` for every planet in the
  reveal: chips on facts (KILLED YOU / SAVED YOU / MADE IT WORSE) and a short summary
  line on the picked planet. Luck gets a line too ("Luck was on your side").
- **Text size:** nothing in Press Start below 10px.
- **Help & welcome:** paged modal (Prev / Next, dots). Page 1 is today's welcome; then
  reading a planet (danger colours, signs), how the year goes (hidden facts, FOUND,
  counters), PIP's blind spot, daily modifiers, Codex & album. The first-visit welcome
  and Help use the same pages.
- **Install:** service worker (`sw.js` at the root) caching the game files, network-
  first for the HTML; cache name stamped by `scripts/stamp.sh` with the version; not
  registered on localhost (unless `?sw=1`); `pages.yml` copies it into `_site`.
- **Share card:** a pixel-art PNG (planet, name, day #, verdict / death day, streak,
  modifier if any). Phones share it as a file with the text via the share sheet;
  desktops copy the text and offer a "Save image" button.
- **Planet album:** every planet you lived on (daily and endless), stored as a compact
  snapshot (not regenerated: content changes would alter old planets), newest first,
  capped (e.g. 300). Opens from the nav; each entry shows the planet, name, date,
  verdict and the diary.
- **Codex goals:** for each thread with a locked entry, a hint at where its next entry
  turns up ("turns up on volcanic worlds"), derived from the content.
- **Audio:** synthesised with Web Audio (no audio files), crunchy PS1 feel (low sample
  rate, bit-crushed, short): UI select, typewriter blip (quiet, throttled), landing,
  survive jingle, death sting, codex unlock, modifier alert. Off whenever FX is off;
  starts only after a user gesture.
