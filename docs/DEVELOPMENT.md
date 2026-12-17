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
- Keep `text` short (90 characters at most): it is shown on the pick cards.
  Twists are hidden until after the pick and come out in the diary.

### Adding a fragment

```js
{ id: 'q-unique-id', text: 'One or two sentences. {n} is a seeded number.', n: [2, 9],
  tags: ['what-it-provides-or-is'], requires: ['tag'], requiresAny: ['a', 'b'], excludes: ['tag'],
  danger: 'harsh' | 'lethal', window: [fromDay, toDay], counters: ['caves', 'allies'],
  death: 'lowercase line after "Day N: "', survive: 'lowercase line after "Day 365: "',
  omens: ['First warning sign, a full sentence.', 'A worse one.'],   // required on dangers, 1–3
  log: 'A quiet diary day on this planet, a full sentence.',        // required on worlds and skies
  lore: '#brightwell', visual: { glow: '#ff6a00' } }
```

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
