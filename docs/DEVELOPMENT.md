# Developing Pocket Planets

Plain HTML, CSS and JavaScript modules. No build step and no dependencies.

## Run it locally

```sh
python -m http.server 8000
# open http://localhost:8000/
```

Debug switches, which only work on `localhost` or `127.0.0.1`:

| Parameter | Effect |
|---|---|
| `?date=2027-01-05` | pretend today is that date |
| `?debugPick=0..3` | auto-pick that planet for today |
| `?debugCodex=1` | open the Codex on load |
| `?debugWelcome=1` | show the first-visit welcome on load |
| `?debugEndless=1` / `=0..3` | start endless mode (and auto-pick) |

`dev.html?seed=2026-12-16&days=3` shows days of planets with every detail and
fate visible, which helps when writing content. Add `&soft=1` to see the
non-WebGL fallback renderer.

## Tests

```sh
bash scripts/test.sh          # all tests, in headless Edge/Chrome
bash scripts/test.sh gen      # one file: core | gen | balance | state | render | game
```

Or open `tests.html` in a browser. `scripts/shot.sh <page> <out.png> [W,H]`
takes a headless screenshot. The balance tests simulate 3,000 days and print
the live metrics (survival %, lore %, top causes of death).

## How a planet is made

- `js/generator.js` seeds an RNG with `"<date>#<slot>.<reroll>"` and picks:
  a world, a sky, 2–3 quirks, maybe a lifeform, maybe a twist.
- Content lives in `js/content/`:
  - `worlds.js`, `skies.js`, `quirks.js`, `life.js`, `twists.js`: the base
    library.
  - `packs/*.js`: themed packs (volcanic, desert, ocean, forest, frozen, gas,
    crystal, fungal, general).
  - `lore.js`: Codex threads and entries, with a short lore bible at the top.
  - `rules.js`: planet-wide theme rules (for example, no aquatic life on lava
    worlds).
  - `index.js`: merges everything and holds the tuning settings
    (`loreWeight`, `themeBoost`, `lifeChance`, `twistChance`, `harshRisk`).
- `js/fate.js` decides survival from the danger fields on each fragment, then
  writes the year's diary (`fate.log`): an arrival, quiet days from `log`
  lines, warning signs from the killer's `omens`, close calls with other
  dangers (`omens[0]` then `survive`), the twist's `log`, and the final line.
  The diary uses its own random stream, so it never changes who survives.
- On a fatal year the diary runs calm, then dangerous, then dead: the killer's
  warnings (and what made it worse) run unbroken from its first warning to the
  death. Another danger's warning appears only with its outcome (a close call or
  an aftermath), so no thread is left hanging.
- A survived year with a story and no closing line of its own ends on the
  story's last beat.
- **One wildcard.** A planet keeps at most one quirk that doesn't belong to its
  theme (no `requires`/`requiresAny`, and no matching `suits`), as long as
  themed quirks are left that fit. `suits: ['tag']` marks what a fragment goes
  well with without requiring it: it is weighted up where it fits and down
  where it doesn't. Skies use it to match their world.
- A `death` line must name what killed you on its own: it is shown as the
  verdict, often without the diary.
- **Facts change the odds.** A danger's `aggravates` maps a tag to a diary line.
  When another fact on the planet carries that tag, a harsh danger becomes as
  deadly as a lethal one (a counter still beats it), and the line appears between
  the killer's warnings. `counters` work as before.
- **Dangers connect.** A danger you get through mid-year shows its first omen,
  then its `escape` (never its `survive`, which is a year-end summary). On a
  fatal year its `aftermath` shows instead: the event and its lasting cost, in
  words that stand alone, which the thing that kills you later finds you
  carrying. A danger with neither is left out of the diary.
- Every line may refer only to what its fragment's `text` establishes, and a
  `death` line says how you died. A fragment that assumes something a world
  lacks (a seabed, solid ground) `excludes` that world's tag (`bottomless`,
  `gas`).
- **Hidden facts.** The pick card shows every danger and one harmless quirk.
  Other harmless quirks (ones that no danger on the planet counters or worsens)
  stay off the card and turn up in the diary as discoveries, from their `log`.
  After the pick they are listed as FOUND.
- A world's `story` is told ahead of any other fragment's.
- `{stars}` in a text is PIP's star rating on the card.
- Keep `text` short (90 characters at most): it is shown on the pick cards.
  Twists are hidden until after the pick and come out in the diary.

### Adding a fragment

```js
{ id: 'q-unique-id', text: 'One or two sentences. {n} is a seeded number.', n: [2, 9],
  tags: ['what-it-provides-or-is'], requires: ['tag'], requiresAny: ['a', 'b'], excludes: ['tag'],
  danger: 'harsh' | 'lethal', window: [fromDay, toDay], counters: ['caves', 'allies'],
  death: 'lowercase line after "Day N: "', survive: 'lowercase line after "Day 365: "',
  aggravates: { 'tag': 'How that fact makes this worse, a full sentence.' },   // dangers only
  escape: 'How you got through it this time, following omens[0].',          // dangers only
  aftermath: 'The event you survived and its lasting cost, standalone.',     // dangers only
  story: ['Beat one.', 'Beat two.', 'Last beat.'],                            // harmless only, 2–3
  omens: ['First warning sign, a full sentence.', 'A worse one.'],   // required on dangers, 1–3
  log: 'A quiet diary day on this planet, a full sentence.',        // required on worlds and skies
  lore: '#brightwell', visual: { glow: '#ff6a00' } }
```

`visual.features` draws the story on the planet: `crack`, `sinkhole`,
`lights` and `webs` are painted on the surface; `towers`, `spider`, `walker`
and `flyer` are props standing on it (see `js/render/features.js`). A feature
from the twist or a hidden quirk shows only a faint hint until the year is
over. Only tag a fragment whose text the picture agrees with. To review them,
open `dev.html?feat=spider,towers&revealed=1` (add `secret=1` for the hints).

A hidden quirk's `log` is how the player first learns of it, so write it as a
discovery: something the surveyor notices, not something they already knew.

Trait tags (`aquatic`, `airborne`, `plants`, `ice`, `snow`, `heat`,
`weather`, `ground`, `desert`, `tropical`, `day-cycle`) let the theme rules
keep planets coherent. Run the tests after adding content: they catch
contradictions, unfilled `{placeholders}`, unreachable lore and balance
drift.

## Deploying

Every push to `main` runs `.github/workflows/pages.yml`. It runs the tests,
then publishes `index.html`, `css/`, `js/` and `fonts/` to GitHub Pages.
This needs a one-time setting on GitHub: **Settings → Pages → Build and
deployment → Source: GitHub Actions**.
