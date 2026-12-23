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
| `?debugWelcome=1..7` | show the first-visit welcome on load, at that Help page (5 is surveyors, 7 is Records) |
| `?debugEndless=1` / `=0..3` | start endless mode (and auto-pick, which opens the diary; add `debugPick` too for both picks) |
| `?debugModifier=m-solar-maximum` / `=none` | give today's rounds that modifier (ids in `js/content/modifiers.js`), or none |
| `?debugAlbum=1` | open the Records (an empty album is filled with past days) |
| `?debugRare=rare-ark` / `=1` | put that rare world (ids in `js/content/rares.js`; 1 = the first) in slot I of every round |
| `?debugRegister=1` | open the Records' Incidents tab (an empty register shows past days' deaths, unsaved) |
| `?debugInstall=1` | show OPTIONS' Install app button even where the browser doesn't offer it |
| `?debugPoll=fail` / `=loading` | show the crew poll's lost-connection or loading state on the reveal |
| `?debugShare=1` | open the share card after the pick (use with `debugPick`) |
| `?sw=1` | register the service worker (it is off on local servers) |

`dev.html?seed=2026-12-16&days=3` shows days of planets with every detail and
fate visible, which helps when writing content: the day's modifier, danger
colours, twist clues, PIP's stars and why each planet's year went the way it
did. Add `&soft=1` to see the non-WebGL fallback renderer.

### Phones

The mobile baseline is a Pixel 10 Pro: **412 × 915** CSS px, with no sideways
scrolling anywhere. Headless browsers won't size a window that small, so
`phone.html` (dev only) shows the game in a 412 × 915 frame and reports any
horizontal overflow. Everything in its query goes to the game, plus `w`/`h`
(frame size), `click` (CSS selectors, `|` between, clicked once loaded),
`wait` (ms before that) and `scroll` (px, or `end`):

```sh
bash scripts/shot.sh "phone.html?debugPick=1&click=.journey%20.skip" out.png 560,940
```

Keep Press Start text at 10px or more, and tap targets at 44px. For desktop screenshots
that click, use `phone.html?w=1280&h=800&...` with a `1500,900` window.

## The UI

`js/ui/app.js` runs the screens (pick, diary, reveal) and the modals; the rest
of `js/ui/` holds its parts: `keys.js` (keyboard rules), `explain.js` (chips and
summaries from `fate.explain`), `help.js` (the Help pages), `detail.js` (how a
planet is shown: PIP's rating, stats, facts, and the full planet view), `album.js` (the
Records dialog), `shell.js` (the pixel icons and the OPTIONS panel), `cards.js` (the row of
four planet cards), `diary.js` (the year track), `mood.js` (how the diary's planet reacts),
`outcome.js` (the reveal's outcome panel, stat roll-up and decider chip), `poll.js` (the crew
poll's shares). Outside it: `js/album.js` (album snapshots), `js/codex.js` (Codex
hints), `js/sharecard.js` (the share PNG), `js/audio.js` (sound).

- **Daily and Endless share one set of screens.** The header is one slim row: the title and
  its day line (`DAY #N` or `ENDLESS ROUND R`), then Help, Records, the `Daily | Endless`
  toggle (`aria-pressed` on the mode on show, gold like Map | List) and OPTIONS. On phones
  (720px and under) only the title and the toggle stay up there; Help, Records and OPTIONS move
  to the **thumb bar**, four equal buttons at the bottom (PLANETS, RECORDS, HELP, OPTIONS, each a
  12×12 pixel icon over its label; PLANETS is a ringed planet). The one whose screen or dialog is
  open is gold. The footer's credits move into Help ▸ About on phones.
  **OPTIONS** (`optionsPanel` in `js/ui/shell.js`) drops from the header on desktop and rises
  from the thumb bar on phones: CRT FUZZ (FX) ON | OFF, SOUND ON | OFF (it reads "Needs FX on"
  while FX is off), and Install app while the browser offers it (`beforeinstallprompt`; never
  once installed; `?debugInstall=1` shows it anyway). A press outside it or Esc closes it. Its slot (`#options-slot`) is `display: contents`, so
  opening it never moves the header's buttons.
  **Records** opens the Records dialog on its Planets tab. The **status strip** (`#stats`,
  built by `statusStrip` in `js/ui/status.js`) hangs under the header on the pick screen only:
  who is going down (portrait, NAME · CLASS, the endless line, trait chips; on phones the chips
  are three equal columns), the round's ★ modifier tag and the stats. The diary has no stats
  (they would give the pick away) and the reveal has its own stat boxes. A tap on
  a trait chip or the modifier tag opens its text in the strip's one detail row (one at a time:
  the row's `data-open`). There is no intro card: Help and the welcome explain the game. The stats show in both modes:
  daily's played / survived % / streak / best and the last 14 days; endless's this run's rounds
  played / survived / survived % / best run (most rounds survived in one day's run, all time:
  setting `endlessBest`, raised at each pick) and its last 14 rounds (`results` in the saved run,
  `pp.endless`; runs saved before it resume without them). While a diary is read the stats leave
  that pick out, so they don't give it away. The 14 cells fold into two rows of seven. Under 720px
  each number sits over its label, small. The diary
  stage (under its head) and the outcome panel (under why) show the modifier's full strip.
- **Pick** has two views, Map (the default) and List, toggled by two small tabs hanging off the
  status strip's bottom edge and remembered in the `pickView` setting. Both show the chosen
  planet's **brochure card**: `I · NAME`, PIP's stars and comment, the stats line, a gold Live
  here button, then the facts. Planet I is chosen when the screen opens. **List** puts the
  **card row** (`cardRow` in `js/ui/cards.js`) over the brochure: four bevelled cards, each its
  numeral, the planet and its name (no temperature), the chosen one gold with a ▼ under it. On desktop
  List puts the cards two by two on the left and the brochure on the right, like Map (no ▼ there).
  **Map** has no card row (the map's planets are what you tap, and phones need the room): on
  desktop the map is on the left and the brochure on the right; on phones the map sits above it.
  The row is still built in Map view, unshown, to hold the selection for the keys.
  - **Map** (`js/ui/solar.js`): the four planets circle a sun, hottest nearest. It has no
    panel of its own: a click or tap on a planet chooses it (its brochure shows), and the chosen
    planet is ringed on the map. Each planet's label is its numeral only (what keys `1`–`4` go
    by). The geometry is
- **Turning planets:** a planet in a card or the diary (`planetCanvas` in `app.js`, so not
  the map's or the reveal's cards) can be dragged round: `mountPlanet(..., { turnable: true })` in
  `js/render/views.js`. Both renderers take the `{ yaw, pitch }` turn and keep the light
  where it is. A drag never counts as a click (so it doesn't read the diary on).
- **Diary** is a stage: the head (I · NAME, YOUR YEAR, the read-on hint, Skip ▶▶), the
  modifier, the **year track**, then the planet beside a big DAY counter, and on the right a
  **text box** holding only the entry on show (DAY d · ENTRY n tag, typed out, a ▼ when it's
  done), with ◀ Prev and Next ▶ under it; Prev is how you read earlier entries. Every entry of
  the year sits invisibly in the box's one grid cell (`.tb-ghost`), so the box is as tall as the
  longest entry from the start and Prev / Next never move as you read.
  The track (`trackTicks` in `js/ui/diary.js`) draws a tick for each entry read so far and a ▼
  over the day on show, never one for an entry still to come, so it can't give away a short year.
  The label has no total for the same reason. Space/Enter anywhere, or a tap on the stage, reads
  on. **The planet reacts:** it turns a little further through the year with each entry
  (`turnTo`), and `entryMood(entry)` (`js/ui/mood.js`) gives the entry a mood from what it is
  about: heat, cold, quake, dark or glow, from the danger kind first, then the fragment's tags.
  The stage's `data-mood` tints the planet (with FX off too); the quake shake and the glow's
  sparks need FX on and no reduced motion. Entries know what they are about through a hidden
  `about` field (a fragment id) that `js/fate.js` sets on each log entry: it is not enumerable,
  so it never reaches JSON and the legacy hashes stay put. The arrival, the alive/dead line and
  calm days without one have no mood. The end ▶︎ (or Skip) goes straight to the reveal,
  animated (the stamp pops, the why types out, the survive or death sound plays, the stat boxes
  roll up) with the unlock toasts. Back on the reveal later (a reload, a mode switch) it is still.
- **Reveal:** one layout in both modes. The **outcome panel** (`outcomePanel` in
  `js/ui/outcome.js`): a pixel skull or check stamp, YOU DIED / YOU SURVIVED, DAY d · NAME, why
  and the luck line, the modifier; then the actions: daily, SHARE and NEXT PLANETS hh:mm:ss;
  endless, Next planets ▶︎ and RUN ENDS IN hh:mm:ss. Under them four **stat boxes** (daily:
  played, survived %, streak, best; endless: played, survived, survival %, best run) and the 14
  pips. The boxes roll up from the numbers before this pick (`rollUp`), and a box whose number
  went up (streak and best in daily, best run in endless) flashes gold. On desktop the stamp and
  text sit left, the actions and boxes right. On phones the stamp is small, on the verdict's line,
  and the day and why under it take the panel's full width. Then the **card row** again, now with each planet's
  name, LIVED or DIED, and the crew poll as a bar and percentage on one line under it (daily
  only; your pick's bar gold). The poll's slot takes no room while it is empty (lost, or not
  there), so the cards stay short. `pollShares` in `js/ui/poll.js` turns the counts into shares, counting you
  in when no counts have come back yet. While it loads each card shows …; if it fails, the row
  says "Connection to Brightwell Interstellar lost." The day's total is not shown. Choosing a
  card shows that planet below. **On phones** only its ending: the last entry, then the
  **decider** (`decider()`: the fact that decided the year, by its chip: what killed you, else
  what saved you, a friend, or what you countered; the chip on its own line, the fact under it), then two folds, THE YEAR · n ENTRIES and THE PLANET · n FACTS (the
  brochure, stats, luck, facts with chips, the surveyor card). Whether each fold is open is
  remembered while you move between cards. **On desktop** the facts sit left and the year right,
  in its own scroll box (THE YEAR · n ENTRIES), so the two scroll apart. The layout is drawn again
  when the window crosses 720px.
- **Unlock toasts** (tappable, gone after 5 s; on phones they sit just above the thumb bar): NEW RARE WORLD REGISTERED, NEW CODEX ENTRY: title
  (or N NEW CODEX ENTRIES), NEW INCIDENT REGISTERED: #007 (`unlockLabel` in `js/ui/detail.js`).
- **Arrows** in buttons are ▶ / ◀ followed by U+FE0E (`\u25B6\uFE0E`), so iOS never draws an emoji.
- **Help** pages through `js/ui/help.js`, with its title and a ✕ pinned at the top like the
  Records'. Its last page, About, holds the credits and the version. However it closes, the player counts as welcomed. Every page is the same height
  (only the page text scrolls), so Prev, the dots and Next stay in one place as you click through.
- **The version** rides on the day line under the title (DAY #3 · v0.1.0), dimmed, never in the
  title itself, so a long release tag can't widen the title's row and push the nav onto
  another row. Phones hide it there (it would wrap the day line beside Daily | Endless); Help ▸
  About still shows it.
- On desktop `#scroller` reserves a scrollbar gutter on both sides, so the column stays centred
  on the screen like the header and their edges line up.
- **Facts** are coloured by `lines[i].danger` like the diary's tones; `clue`
  lines show as SIGN. After the verdict each fact gets chips from
  `fate.explain`, and your pick a summary and luck line.
- **One look for a planet** (`js/ui/detail.js`): `pipBlock` (PIP's stars on one line, its
  comment under them) on the brochure card, the reveal and the Records alike;
  `fmtStats`, `factItems`/`facts`. `planetDetail(view, { canvas, extra, writeBrochure })`
  draws a whole planet (rare badge, name, PIP, brochure, stats, luck, facts with chips,
  the year) from a normalised view: `planetView(planet, { isPick, label })` for a live one
  on the reveal, `entryView(snapshot)` for the Records' page, so both look the same.
  Wording: YOU SURVIVED / YOU DIED; the other planets' years are headed IF YOU HAD
  PICKED THIS: YOU WOULD SURVIVE / DIE. Your pick is marked by a pixel flag (`px-flag`;
  ★ is PIP's, the modifiers' and anything new).
- **Records** (the album, Incidents and Codex tabs): each pick stores a snapshot in
  `pp.album` (newest first, at most 20: `ALBUM_CAP`; an older, longer save is cut down when read), with what the reveal showed: PIP, the brochure,
  the facts' chips and the why lines. Snapshots are never regenerated; older ones lack
  those and are shown without them. The grid draws still thumbnails with
  the software renderer, so it opens no WebGL contexts. The tabs (or ◀ PLANETS) and the ✕
  sit in an opaque header bar outside the scroller; only `.album-body` under it scrolls.
- **Codex and Incident Register** record only what your own pick led to: the picked
  planet's lore (whether you lived or died), and its death, under `pp.register` (one
  entry per killer, with a count). The register's catalogue is every fragment that can
  kill (`danger` harsh/lethal, or `dooms`), from `js/register.js`, so new content
  raises its total by itself. It is the Records' second tab (`js/ui/register.js`); what
  you haven't died of yet shows locked, like an unread Codex entry.
- **Rare worlds** (`js/content/rares.js`): about one round in fifty has one (`rareChance`
  in `js/content/index.js`), never before `rareFrom`, so a day already played can't change.
  Move `rareFrom` to the deploy date when shipping. Each has a fixed world, sky, twist and
  name; quirks and lifeform are drawn, with quirks giving its `favour` tags weighted ×8, so
  a visit can end either way (a test holds each to 15–85% survived). Picking one collects
  it in `pp.rares`; the UI marks it with gold sparkles (`js/ui/rare.js`). Review them with
  `review.html?rares=1`.
- **Codex goals** come from the content: the themes (world tags, or a
  fragment's `requires`) and kinds of the fragments linked to a thread. A new
  theme tag needs a phrase in `THEMES` in `js/codex.js` to be named.
- **Sound** is synthesised at 11 kHz and crushed to 4 bits. It plays only with
  FX on and SOUND on in OPTIONS (setting `sound`), and only after the first
  press or key. The modifier alert sounds once per round (setting `modifierHeard`, the round's seed key).
- Storage errors must never stop the game: `js/storage.js` falls back to
  memory (taking what was already saved with it), and the album, the largest key, trims itself rather than fail.
- **A new day:** a tab left open past midnight reloads into the new day when you
  come back to it, or at once on a pick screen; never mid-diary or with a dialog open
  (`checkNewDay` in `js/ui/app.js`). `?date=` turns this off.
- **WebGL:** one shared context draws every planet (`js/render/views.js`). If it is lost,
  drawing switches to the software renderer until the browser restores it. While planets
  move, a canvas the page isn't showing (the map's hidden cards) is not redrawn.

## Tests

```sh
bash scripts/test.sh          # all tests, in headless Edge/Chrome
bash scripts/test.sh gen      # one file: core | gen | balance | state | render | game | themes | ui | poll | legacy | abstract | lint | surveyor
```

**Content lint** (`tests/lint.js`, run by `tests/lint.test.js`) checks the review rules a
machine can: a diary line that mostly repeats its card text, an escape or survive line that
needs a cave or outpost the planet may not have, rock and hill lines on shaped worlds, two
dangers competing in a fatal year, and any line told in over 4% of years. Lines that broke a
rule before it existed are listed in `tests/lint-baseline.js`: rewording them would change
diaries already read, so that is a decision, not a fix. The baseline may only shrink.

**Samples for self-review.** `bash scripts/samples.sh "n=30&seed=batch-1"` prints a batch of
planets as plain text (the card, then the year), alternating lived and died, with the lint
flags beside each, and ends with a `review.html?picks=...` link for the same planets. Narrow it
with `has=<fragment ids or prefixes>` or `tag=<tag>`. Read a batch before every review round.
`surveyor=1` plays each round with its own surveyor (the seed must hold a date from
`charactersFrom` on, e.g. `seed=2027-01-05-sv`); `trait=1` keeps only years a trait mattered in,
`trait=decided` only years one decided. The review link carries `&surveyor=1`, and
`review.html` then shows each planet's surveyor, their traits and what the traits did.

Or open `tests.html` in a browser. `scripts/shot.sh <page> <out.png> [W,H]`
takes a headless screenshot. The balance tests simulate 3,000 days and print
the live metrics (survival %, PIP top-pick %, lore %, top causes of death),
then the same for modifier days, and each modifier's survival and PIP top-pick %.

## How a planet is made

- `js/generator.js` seeds an RNG with `"<date>#<slot>.<reroll>"` and picks:
  a world, a sky, 2–3 quirks, maybe a lifeform, maybe a twist.
- Content lives in `js/content/`:
  - `worlds.js`, `skies.js`, `quirks.js`, `life.js`, `twists.js`: the base
    library.
  - `packs/*.js`: themed packs (volcanic, desert, ocean, forest, frozen, gas,
    crystal, fungal, general), plus `abstract.js` (the six shaped worlds)
    and `oddities.js` (surreal ordinary worlds and fragments).
  - `lore.js`: Codex threads and entries, with a short lore bible at the top.
  - `rules.js`: planet-wide theme rules (for example, no aquatic life on lava
    worlds).
  - `modifiers.js`: daily modifiers (see below).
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
- **From `newFrom` on** (older rounds keep the old rules): the killer's warnings come in
  the last weeks before it strikes; a danger you live through, with an `escape`, shows it
  after its last warning; a fatal year tells one other danger at most; a twist that saves
  you gets its own line; a `late: true` twist (a reveal about the year so far) comes after
  the middle of the year; a story is told before the closing danger's warnings; quiet days
  go in the longest empty stretch, and any stretch over ten weeks is filled if lines are
  left. A diary runs to 11 entries at most (9 before). An alien name now and then carries
  a numeral ("Vessa IV", 6% of alien names, after the epithet roll); never digits, and most
  names have none (`js/names.js`).
- `{stars}` in a text is PIP's star rating on the card.
- `fate.explain` says why, in fragment ids (the same as `lines[i].id`):
  `killedBy` (or null); `worsened: [{ danger, by }]` (a harsh danger
  aggravated by another fact; or, with two uncountered harsh dangers, the later
  one kills and the others made it worse); `saved: [{ danger, by }]` (a danger
  neutralised by a counter, `by` being the fragment that provides the counter
  tag, preferring one on the card over the hidden twist; or the twist that
  `saves`); `luck`: `'lucky'` / `'unlucky'` when a lone harsh danger was
  survived / killed on the `harshRisk` roll, else null. It is bookkeeping only
  and draws no random numbers.
- Keep `text` short (90 characters at most): it is shown on the pick cards.
  Twists are hidden until after the pick and come out in the diary.
- Each line of the card carries `danger: 'harsh' | 'lethal'` when its fragment
  is dangerous (`dooms` counts as lethal), whether or not it is countered.
- A twist's `clue` (90 characters at most) is shown on the card as a line of
  kind `clue` (id `<twist id>:clue`), just before the hidden twist line. It is
  something odd you could notice before landing that hints at the twist without
  naming it. Every twist that can kill (`dooms` or `danger`) must have one; give
  harmless and saving twists clues too where a good one exists, so a clue is not
  a death sentence. A clue must fit every planet the twist can land on (mind its
  `requires`/`excludes`), and should not make the outcome obvious.

### PIP

PIP's stars are not random. PIP surveys geology, not biology: it rates the
planet as if its lifeform (the LIFE line) were not there, using the same rules
as the fate (aggravation included) but without dice (`assessFate`). Survivable
(including a lone harsh danger) is 4–5 stars, deadly is 2–3, and `PIP_NOISE` in
`js/generator.js` (0.3) flips that many planets the wrong way, seeded per
planet. The balance tests keep "always pick PIP's top-rated planet" at 52–62%
of days (the base rate is ~43%): useful, never a win button. Stars are settled
before any text is filled, so `{stars}` quotes PIP's rating everywhere.

### Daily modifiers

`js/content/modifiers.js`. About 35% of rounds (daily and each endless round,
seeded by the round's seed key) get one modifier, the same on all four planets
(`planet.modifier = { id, title, text }`, else null; `dayModifier(seedKey)` in
`js/generator.js` gives it for any key). A modifier is
`{ id, title (≤ 24), text (≤ 90), tuning?, weigh? }`: `tuning` overrides the
settings in `index.js` for that round; `weigh: [{ cats?, tags?, lore?, by }]`
multiplies the weight of fragments with any of `tags` or a `lore` link in the
list (in `cats`, default all categories). It is applied to a copy of the
content, never to `CONTENT`. The text tells the player what changed, in the
game's voice. The balance tests force each modifier on 200 days: every day
still has 1–3 survivors, and each modifier keeps survival within 25–60%.
`generateDay(key, content, { modifier: id | null })` forces one, or none.

### Adding a fragment

```js
{ id: 'q-unique-id', text: 'One or two sentences. {n} is a seeded number.', n: [2, 9],
  tags: ['what-it-provides-or-is'], requires: ['tag'], requiresAny: ['a', 'b'], excludes: ['tag'],
  danger: 'harsh' | 'lethal', window: [fromDay, toDay], counters: ['caves', 'allies'],
  clue: 'Twists only: an oddity visible before landing.',          // required on deadly twists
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

### New content and old rounds

Records in a pack wrapped with `freshPack()` in `js/content/index.js` carry
`fresh: true`. A round whose date is before `CONTENT.newFrom` is generated from
a copy without them (`roundContent()` in `js/generator.js`), with no abstract
worlds, no fresh arrival or quiet-day lines, and only the first `log` line and
the original `story` of every fragment. So an old round never changes when
content is added. `tests/legacy.test.js` pins hashes of old daily, endless
and modifier rounds; if it fails, new content leaked into old rounds. Move
`newFrom` to the release date when the content ships.

A `log` may be an array (`[original, alt, alt]`) and a world may have
`stories: [[...], ...]` besides `story`: one of each is picked per planet from
the `variant` stream, so a world told twice reads differently.

### Abstract worlds

About one slot in ten (`abstractChance`, 0.1; never the rare slot) holds an
abstract world: paper, Möbius strip, railway moons, open sky, shell, ring world,
space beetle, built planet, breathing planet, flat world, and (from `wondersFrom`) the puzzle
cube, a station wreck, a garden, wandering poles, a skeleton, a cheese moon and a flesh planet
(the old cube is retired). The
roll is seeded by `"<seedKey>#<slot>#abstract"` and survives rerolls. Their
content lives in `packs/abstract.js` and every fragment there requires
`'abstract'` plus its shape tag.

**Closed rule.** On an abstract planet, a fragment joins only if it requires
one of the abstract tags (`ABSTRACT_TAGS` in `js/generator.js`) or carries
`anywhere: true`. Use `anywhere` for twists and quirks that make sense on any
world, a paper one included (no lava, no seabed, no weather). Generic arrival
and quiet-day lines are only partly closed: the sky world counts as no dry land,
but a few generic lines about rocks and hills can still appear on a cube or paper
world. Arrivals accept `requiresAny`, but no line uses it yet.

**Shapes.** A world whose `visual.shape` is set is drawn from a mesh in
`js/render/shapes.js` (`shapeModel(visual, t)`: textured and flat triangles in
body space, within `SHAPE_EXTENT`) instead of a sphere. GL draws them with
shader modes 7 (textured) and 8 (flat), double-sided; the software renderer
rasterises them with a z-buffer. The patterns `paper`, `grid`, `puffs`,
`quilt` and `ripples` were added for them and for the oddities. The shell, ring, beetle and flat
world rock gently rather than turn right round (`shapePose`), so they always show the side that
reads; the flat world turns about its own middle, tipped toward you, inside `shapeModel`. The breathing planet scales itself by `breath(t)` (between 0.75 and 1) inside
`shapeModel`. A world's `visual.variants` (a list of looks) gives each planet one of them, or the
world's own, by seed. A fragment's `visual.birds` (a colour) puts a small flock round a
shaped world; `visual.heat` makes the cube's tiles glow. An abstract planet's nickname
comes only from its shape's names (`names` in `packs/abstract.js`), and it always has
one: never an alien name.

Abstract dangers are weighted up (`DANGER_WEIGHT`), and a few worlds' on their own, so each
world survives about as often as an ordinary one; `tests/abstract.test.js` holds them within
six points. A danger's `hurt` line is said, between its warnings, when an earlier danger
left you with a lasting cost (an aftermath): the old injury catching up with you.

**The wonders** (`CONTENT.wondersFrom`, the third content date after `newFrom` and
`charactersFrom`). `packs/puzzle.js`, `packs/wonders.js` and `packs/dinosaurs.js` are wrapped by
`wondersPack` in `js/content/index.js`, which marks every fragment `fresh` and `wonders`.
`wondersGate` (top of `roundContent`, `js/generator.js`) hides `wonders` content from rounds
before `wondersFrom` and removes `retired` fragments (the old `w-cube` and its quirks) from
that date on, so a day already played never changes. Date-less keys count as after.
- **Puzzle cube** (`visual.shape: 'puzzle'`): a 3x3x3 of 26 pieces with a sticker colour per
  biome face. One slice turns each week (`PUZZLE_WEEK`) and the turns add up, and the dome rides
  its piece. A biome quirk carries `visual.face` (which face your dome is on) and a placement
  quirk `visual.piece` (`centre`, `edge`, `corner`). The tundra and lava biomes carry their own
  danger, so a biome is a fact and a risk in one card line.
- **Moving shapes**: `compass` (a dipole whose axis swings) and `flesh` (heartbeat, growing
  buds) animate inside `shapeModel`; `hulk`, `topiary`, `carcass` and `cheese` are still.
- **Dinosaurs** (`w-dino`, tag `dinosaurs`) are an ordinary world, not abstract: its fragments
  require `dinosaurs`, the world is weighted 0.5, and it shares skies and generic fragments.
- **Class stories** (`CLASS_STORIES` in `js/content/rewrites.js`): a world's own story told the
  way a class would live it, `{ worldId: { classId: [three beats] } }`. `fateFor` swaps the
  story in only when that class plays and `hasWonders` is true, so earlier rounds and every other
  class keep the original. Beats are spread over months: no "all year".
- `samples.html?world=<id>` forces one abstract world into slot 0, to read its diaries
  (`bash scripts/samples.sh "world=w-hulk&n=6&seed=x"`).

To look at one: `?date=<newFrom or later>&debugAbstract=w-mobius` in the game,
or `review.html?abstract=1` for every abstract world, lived and died, with the
diary.

### Surveyors

From `CONTENT.charactersFrom` (`js/content/index.js`) every round is played by a **surveyor**:
a class (with a fixed trait), one or two random traits from the class's pool of ten, a name
and a look. Content lives in `js/content/surveyors.js` (classes, traits, names),
`js/content/surveyor-lines.js` (each trait's diary lines) and `js/content/kinds.js`; the
rolling in `js/surveyor.js`; the portrait in `js/render/surveyor.js`; the screens in
`js/ui/surveyor.js`.

- **Who plays.** The daily surveyor is rolled from `"<date>#surveyor"`, the same for
  everyone. Endless sends surveyor `n` of the day's run (`"endless:<date>#crew:<n>"`, never the
  class of the one before); `n` goes up by one after each death. The class is drawn on the seed,
  traits on `fork('traits')`, the name on `fork('name')`, the look on `fork('look')`, so a new
  name list changes nobody's traits.
- **Kinds.** Every harsh danger (and either-way creature) is labelled with what kind of
  danger it is (`plants`, `storms`, `machines`...) in `js/content/kinds.js`, merged onto the
  fragment as `kind`. Only traits read it, so labelling never changes a planet.
- **Traits.** A trait `guards` some kinds (a harsh danger of that kind drops to
  `guardedRisk`, 15%, and stops counting towards "two harsh dangers kill"), `exposes` some (a
  harsh danger of that kind rises to `exposedRisk`, 60%, even when something on the planet
  counters it), or scales your `risk` (careful ×0.35, reckless ×1.8, kept within `minRisk` and
  `maxRisk`). On a danger with kinds on both sides, the expose wins. Lethal dangers are never
  touched. Two traits clash when one guards a kind the other exposes; a surveyor never holds
  both (`clashes`).
- **The planets never change.** The card, PIP, the hidden facts and the planet's look come
  from the fate without a surveyor; `fateFor(planet, surveyor)` (`js/generator.js`) then
  re-runs only the year, on the same `fate` stream. Its inputs sit on a non-enumerable
  `planet.fateInput`.
- **Round check.** If a surveyor's traits leave a round with no survivor or four,
  `checkRound` flips the single closest roll (the luckiest death or unluckiest life, lower slot
  on a tie) with `forceLuck`. No new randomness. It fires on about 4% of rounds.
- **Diary lines.** On their own stream (`trait`): when a trait decided the year its `saved`
  or `got` line is told (after the killer's last warning, or just before how you got through
  the danger it saw off), taking a generic or plain quiet day's place in a full diary; and with
  a 60% chance one generic quiet day is told in the surveyor's voice (`quiet`). A guard or
  expose trait's `saved`/`got` lines are `{ kinds, text }`, covering every kind the trait names;
  the line told is the one for the danger's main kind (its first kind the trait touches), else
  any that fits. A luck trait's lines talk about "the warnings", so they are told only in a
  diary that has shown one, and a guard's `saved` line only when the diary told the danger it
  guarded. A line may say `{thing}`: the danger's own noun (`NOUNS` in `kinds.js`, merged as
  `noun`, "the giant ticks"), else the kind's (`KIND_NOUNS`); only living and machine kinds use
  it. `tests/surveyor.test.js` bans a bare "it" in these lines. The diary never grows.
- **Blurbs are habits.** A trait's description says what you do ("You follow your curiosity
  without thinking."), then what it does to a year. Never a diary entry.
- **What a fate says.** `fate.odds` (`{ chance, danger }`), and `fate.explain.traits`:
  `{ id, effect: 'guard'|'expose'|'risk'|'line', danger }` for each trait that mattered.
  Saves and aggravations credit a trait as `by: 'trait:<id>'`; the reveal chips the danger
  and `traitLine` (`js/ui/explain.js`) says what the trait did, naming the danger by kind
  (`KIND_NOUN`): "Green Thumb saw you through the spores.", "Hay Fever made the pollen
  worse.", "Absorbed in Plants pushed your luck too far."; a trait not yet learned is "Something
  about you".
- **Class knowledge.** `CLASS_LINES` (`js/content/rewrites.js`) lets a class tell a danger's
  diary lines its own way (the Rep knows the Brightwell advert's product). Merged onto the
  fragment as `as`; `fateFor` swaps them in for that class only. Diary fields only, never the
  card, so the pick stays the same for everyone.
- **Rewrites.** `REWRITES` (same file) rewords lines that rounds already played have shown,
  from `rewriteFrom` on: words only, never weights, tags or dangers (`roundContent`).
  `FIXES` (same file, same date) may change a fragment's rules where a line was wrong for the
  planet (no garden tortoise on a frozen world; the day-200 twist waits for day 200), so they
  can change those planets from that date on.
- **Tidy years.** From `rewriteFrom` (`content.rewritten`), a lived year tells at most two
  danger threads, trait-guarded dangers first, and a twist with a set day is told on that day
  or not at all.
- **Pick screen on a phone.** The status strip runs full width like the header: portrait,
  NAME · CLASS, the endless line and the trait chips (always shown: folding them saved no room);
  then the stats, and the modifier as a band like the diary's, whose ▶ opens its text. Opening or
  closing a detail fires `statuschange`, and the desktop map's panel fits itself again.
- **Endless crew.** The run saves `crew: { n, rounds, survived, known, lost }`. A random trait
  is learned (`known`) the first time it matters on your own pick; until then it shows `???`.
  A death sets `lost` and files the surveyor in the Crew memorial (`pp.crew`, newest first, at
  most 100, a snapshot with unlearned traits unnamed); the next round sends surveyor `n + 1`.
  A run saved before surveyors existed starts with surveyor 0.
- **Records.** Daily history and the Incident Register keep `as` (the class id). Album
  entries keep a `surveyor` snapshot (names, blurbs and signs copied, never redrawn).
- **Share.** The daily share adds "as the {Class}", nothing else.

Balance (`tests/balance.test.js`, 600 days): survival 35–50% per class, each trait changes
3–15% of outcomes, the round check fires on 5% of rounds or fewer. On its home worlds
(planets with an uncountered harsh danger its fixed trait guards) a class lives at least 8
points more often than other classes would there, and at most 8 points more often than it does
anywhere: an informed choice, not a win button (about 40–52% at home against 47–49% overall).
`tests/legacy.test.js` checks a surveyor passed to a round before `charactersFrom` changes
nothing. To see them before that date ships, use `?date=<charactersFrom or later>`.

## Crew poll (Firestore)

After the daily pick, the reveal screen shows how everyone picked today
(`js/poll.js`, `js/ui/poll.js`). Counts live in Firestore: database
`pocket-planets-colonists-choice`, one document per day at `polls/<YYYY-MM-DD>`
with fields `p0`–`p3`. A pick sends one `+1`; each reveal-screen view reads once.
Nothing retries. Endless mode is never counted.

**It stays free because the project has no billing account.** Never link one.
On the free plan, Firestore allows 20,000 writes and 50,000 reads a day (reset at
midnight Pacific). Past that, or offline, the panel says
"Connection to Brightwell Interstellar lost." and the game carries on.

Setup:

1. **Rules.** Google Cloud console → Firestore → the database → **Security**.
   The active rule set is read-only: click **Clone rule set**, replace its text
   with `firestore.rules` from this repo, and publish it so it shows as
   **Active**. (Firebase console: Firestore Database → **Rules** → paste →
   Publish.) Do this again whenever `firestore.rules` changes.
2. **Key.** No Firebase needed: Google Cloud console → APIs & Services →
   Credentials → Create credentials → API key. Restrict it to websites
   `https://assassinsgreed.github.io/*` and to the Cloud Firestore API. Put it in
   `apiKey` in `js/poll-config.js` (project id `pocket-planets-518019` is already
   there). The key is meant to be public; the rules protect the data. While it
   is empty the poll is off and shows the lost-connection line.
3. Never click the console's free-trial / "Start free" offer: it creates a
   billing account.

If every request is refused from the start, the named database may not get the
free quota. Create a `(default)` database in the Firebase console (Build →
Firestore Database → Create database, production mode), publish the same rules
there, and set `databaseId: '(default)'` in `js/poll-config.js`.

Local runs never contact Firestore: the panel shows made-up counts. Add
`?debugPoll=fail` or `?debugPoll=loading` to see the other states.

## Deploying

Every push to `main` runs `.github/workflows/pages.yml`. It runs the tests,
then publishes `index.html`, `site.webmanifest`, `sw.js`, `icons/`, `css/`,
`js/` and `fonts/` to GitHub Pages. `scripts/stamp.sh` stamps the version into
the page, the module URLs and the service worker, whose cache is named for the
release and lists every game file, so the installed app works offline and a
new release replaces the old cache.
This needs a one-time setting on GitHub: **Settings → Pages → Build and
deployment → Source: GitHub Actions**.
