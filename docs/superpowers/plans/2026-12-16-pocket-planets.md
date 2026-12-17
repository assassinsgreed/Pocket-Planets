# Pocket Planets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static GitHub Pages daily game. Pick 1 of 4 seeded, procedurally
assembled planets to survive a year on, then see every planet's fate and
details. Includes personal stats, a lore Codex, endless mode and a PS1-style
look.

**Architecture:** Plain ES modules with no build step. A pure, deterministic
core (rng, date, generator, fate, lore, stats, share), which is testable in
any JS runtime, is kept separate from the DOM/WebGL layer (render/*, ui/*).
Content is data in `js/content/*`.

**Tech Stack:** HTML, CSS, JavaScript ES modules, WebGL1, with a 2D-canvas
fallback. Two bundled OFL pixel fonts (VT323 for body text, Press Start 2P
for headings). Tests run in the browser through `tests.html`, headless via
Edge with `python -m http.server`.

**Spec:** `docs/superpowers/specs/2026-12-16-pocket-planets-design.md`

## Global Constraints

- No dependencies, no build step, no backend. Everything must work when
  served as static files from the repo root on GitHub Pages, including from
  a sub-path (`/pocket-planets/`), so only relative URLs are used.
- The daily seed is the **local** date key `YYYY-MM-DD`, never
  `toISOString()` (which is UTC).
- Launch date `2026-12-16` = Day #1.
- Every day: 4 planets, 1–3 survivable, 4 different world types.
- Before the pick, show only the planet image and labels I–IV. No name, no
  text.
- Survival rate per planet across many seeds is between 35% and 50%.
- About a third of planets carry a lore-linked fragment (25–45% accepted).
- Original content only. No HelmetSimulations names, planets or lore.
- Share text format, exactly:
  `Pocket Planets #N 🪐\nPicked II → ✅ survived 365 days\nStreak S · R% overall\n<url>`.
  On a loss: `❌ died on day D`.
- Endless mode never writes history, stats or streaks. It does unlock Codex
  entries.
- `prefers-reduced-motion` and the FX toggle turn off the typewriter,
  rotation and the fuzz overlay.

## Review Focus

1. **The day changes near midnight local time:** `localDateKey` must use
   local fields. Test it with a Date at 23:30 local time.
2. **Corrupt or unavailable localStorage** (private mode, bad JSON): the app
   still plays, falling back to in-memory storage. Test it with a backend
   that throws and one that holds `"{bad"`.
3. **Streaks across month and year boundaries and DST:** date arithmetic is
   done on keys through `Date.UTC`, not by adding milliseconds. Test a
   streak from 2026-12-30 to 2027-01-02, and one across the March DST date.
4. **Unfilled template placeholders or contradictory tags** in generated
   text. A simulation test over 3,000 seeds asserts there's no `{` in any
   rendered text and no exclude conflicts.
5. **Reloading after the daily pick** shows the reveal, not the pick
   screen, and the pick can't be changed. `recordPlay` refuses to overwrite
   an existing key. Test it.

---

### Task 1: Test harness, rng and date

**Files:** Create `tests.html`, `tests/harness.js`, `tests/core.test.js`,
`js/rng.js`, `js/date.js`, `.gitignore`, then run `git init`.

**Interfaces (Produces):**
- `hashString(s: string): number`, a uint32 using FNV-1a.
- `createRng(seed: number|string): Rng`, using mulberry32.
  `Rng = { next(): number in [0,1), int(min, max) inclusive, pick(arr),
  weighted(arr, weightFn), chance(p), shuffle(arr) → copy,
  fork(label: string) → Rng }`.
- `localDateKey(d = new Date()): string`, `addDays(key, n): string`,
  `daysBetween(a, b): number`, `dayNumber(key): number` (launch date = 1),
  `msUntilLocalMidnight(d = new Date()): number`.
- `tests/harness.js`: `test(name, fn)`, `assert(cond, msg)`,
  `assertEq(a, b, msg)`, `run(): {passed, failed}`. It writes lines into
  `#results` and sets `document.title` to `PASS n` or `FAIL n`.

- [ ] Tests: same seed gives the same 10 numbers; `fork('a')` is different
  from `fork('b')`; `localDateKey(new Date(2026, 11, 16, 23, 30))` equals
  `'2026-12-16'`; `addDays('2026-12-31', 1)` equals `'2027-01-01'`;
  `addDays('2027-03-14', -1)` equals `'2027-03-13'`; `dayNumber('2026-12-16')`
  is `1`.
- [ ] Run headless and confirm the tests fail. Implement, run again and
  confirm they pass. Commit.

### Task 2: Generator, fate and lore core (with starter content)

**Files:** Create `js/generator.js`, `js/fate.js`, `js/lore.js`,
`js/content/index.js`, `tests/gen.test.js`.

**Fragment schema:** `{ id, text, tags?, requires?, excludes?,
danger?: 'safe'|'harsh'|'lethal', counters?: string[], window?: [a, b],
death?, survive?, saves?: true, dooms?: true, n?: [a, b], visual?, lore?:
entryId | '#threadId', weight? }`. Worlds also have `temp: [min, max]`,
`pitch`, and `visual.palette` / `visual.pattern`.

**Interfaces (Produces):**
- `generatePlanet(seedKey, slot, {reroll = 0, excludeWorlds = []}) → Planet`.
  `Planet = { key, slot, name, world, sky, quirks[], life, twist,
  fragments[], tags[], lines: [{id, kind, text}], stats: {tempC, gravity,
  dayHours|null}, visual, pip: {stars, comment}, brochure, fate, loreIds[] }`.
- `generateDay(seedKey) → Planet[4]`. Generated in slot order, with world
  types excluded within the day. If there are 0 survivors, the slot at
  `hash % 4` is rerolled until it survives. If there are 4, a slot is
  rerolled until it dies.
- `evaluateFate(fragments, tags, rng) → {survived, day, line, causeId}`.
  Rules: a fragment is neutralised if any of its `counters` is in `tags`. A
  twist with `saves` means survive. A `dooms` twist, or any lethal fragment
  left un-neutralised, means death at the earliest window. Two or more
  un-neutralised harsh fragments also means death, at the second-earliest
  window. Otherwise you survive with day 365.
- `resolveLoreUnlocks(planets, unlocked: string[], codex) → string[]`, the new
  ids. A `'#thread'` lore link unlocks the next locked entry of that thread
  in `order`.

- [ ] Tests: `generateDay('2026-12-16')` is deep-equal on a second call. Over
  3,000 seed keys: 4 distinct worlds per day, 1–3 survivors, no `{` in any
  line or brochure, no fragment whose `excludes` hits another fragment's
  tags, and `requires` always satisfied. A planet with a lethal quirk and its
  counter tag survives. A planet with a `saves` twist survives. A
  `'#mystery'` link unlocks `mystery-1`, then `mystery-2`.
- [ ] Fail, implement, pass. Commit.

### Task 3: Full content library

**Files:** Create `js/content/worlds.js` (~20), `skies.js` (~24),
`quirks.js` (~100), `life.js` (~36), `twists.js` (~36), `lore.js` (threads
and about 40 codex entries), `names.js`, and `brochure.js` (pitches, PIP
comments, closers). Rewire `js/content/index.js`. Create
`tests/balance.test.js`.

- [ ] Tests over 3,000 seeds: per-planet survival is between 35% and 50%;
  planets with lore are between 25% and 45% of all planets; no quirk appears
  on more than 6% of planets; every `lore` id resolves to a codex entry or
  thread; every codex entry is reachable from at least one fragment.
- [ ] Write the content in the voice the spec describes (surreal, specific,
  not Earth-like, with Brightwell, PIP, the Former Tenants, the Driftfolk and
  a mystery thread). Tune the danger values until the balance tests pass.
  Commit.

### Task 4: Storage, stats and share

**Files:** Create `js/storage.js`, `js/stats.js`, `js/share.js`,
`tests/state.test.js`.

**Interfaces (Produces):**
- `createStore(backend?) → { history(), recordPlay(key, {slot, survived,
  deathDay}) → boolean, codex(), unlock(ids) → string[] new, getSetting(k,
  d), setSetting(k, v) }`. The keys are `pp.history`, `pp.codex` and
  `pp.settings`. A throwing or corrupt backend falls back to memory.
- `computeStats(history, todayKey) → { played, wins, rate (0–100 int),
  streak, best, strip: (true|false|null)[14] }`. A streak is a run of
  consecutive calendar days survived, ending today, or yesterday if today
  hasn't been played.
- `shareText({dayNo, slot, survived, deathDay, streak, rate, url}) → string`.

- [ ] Tests: a corrupt backend still records; `recordPlay` on an existing
  key returns false and leaves the record unchanged; a streak from
  2026-12-30 to 2027-01-02 is 4; a gap resets the current streak while
  `best` keeps it; share text matches the Global Constraints exactly for a
  win and for a loss.
- [ ] Fail, implement, pass. Commit.

### Task 5: PS1 planet renderer and starfield

**Files:** Create `js/render/texture.js`, `js/render/gl.js`,
`js/render/soft.js`, `js/render/views.js`, `js/render/starfield.js`,
`dev.html`.

**Interfaces (Produces):**
- `buildTextures(visual, seed) → { surface: ImageDataLike 64×32 (alpha =
  emissive), clouds: 64×32 | null }`.
- `createGLRenderer(size = 128) → { draw(planet, tSeconds) → canvas } | null`.
  A single shared GL context: low-poly UV sphere (12×8), vertex snapping,
  affine UVs (uv·w / w), Gouraud hard-terminator lighting, 4×4 Bayer dither
  with quantisation, cloud shell, additive rim shell, ring annulus and moons.
- `renderSoft(planet, t, ctx2d)`, a per-pixel sphere with the same texture
  and dithering.
- `mountPlanet(canvasEl, planet) → unmount()`, through one shared rAF loop
  that copies the shared GL canvas into each 2D view canvas with smoothing
  off. It honours the motion setting.
- `startStarfield(canvas)`.

- [ ] Verify: `dev.html?seed=2026-12-16` shows four rotating planets.
  Take a headless screenshot, check it visually for faceting, dithering and
  rings or clouds, and check there are no console errors.
- [ ] Commit.

### Task 6: UI, flow, Codex and endless mode

**Files:** Create `index.html`, `css/style.css`, `js/ui/app.js`,
`js/ui/typewriter.js`, `js/ui/dom.js`.

- [ ] Screens: pick → confirm modal → your fate (typewriter) → browse tabs
  I–IV with your pick marked ★ → done (stats, share, countdown). A reload
  restores the reveal. The Codex modal shows threads with counts and locked
  `???` entries, with new entries flagged. Endless: the header button starts
  a run seeded `endless:<rand>`, with rounds `:<n>`, a counter "Run:
  survived X of Y", "Next planets →" and "Back to daily". The FX toggle
  persists in settings.
- [ ] CSS: VT323 body at a whole-pixel size, Press Start 2P headings,
  bevelled panels, a scanline, grain and fringe overlay (`body.fx`), and
  `image-rendering: pixelated` on canvases. Mobile: a 2×2 grid under 640px.
- [ ] Verify: headless screenshots of the pick screen and the reveal (the
  latter by pre-seeding localStorage through `?debugPick=2`, which only works
  on localhost). Text should be readable and there should be no console
  errors. Commit.

### Task 7: Deploy docs

**Files:** Create `README.md`, which covers how to play, running locally,
running the tests, enabling GitHub Pages (Settings → Pages → main / root),
and font licences.

- [ ] Commit.
