# Content schema and placement

The full reference is `docs/DEVELOPMENT.md` ("How a planet is made" to "Abstract worlds"). This
is the working summary. Read an existing record in the same file before writing a new one.

## Where it goes

| Content | File |
|---|---|
| Base worlds, skies, quirks, life, twists | `js/content/worlds.js`, `skies.js`, `quirks.js`, `life.js`, `twists.js` |
| Themed fragments | `js/content/packs/hot.js` (volcanic, desert), `wet.js`, `strange.js`, `frontier.js` (machines, ruins, wrecks, time), `general.js` (theme-neutral) |
| Either-way creatures (`bond`) | `js/content/packs/bonds.js` only |
| Abstract shaped worlds | `js/content/packs/abstract.js` (every fragment requires `'abstract'` plus its shape tag) |
| Surreal ordinary worlds | `js/content/packs/oddities.js` |
| Rare worlds | `js/content/rares.js` (ids `rare-*`, fragments `r-*`) |
| Daily modifiers | `js/content/modifiers.js` |
| Codex threads and entries | `js/content/lore.js` |
| Brochure openers and closers, PIP comments | `js/content/brochure.js` |
| Theme rules | `js/content/rules.js` |
| Tuning (`loreWeight`, `themeBoost`, `lifeChance`, `twistChance`, `harshRisk`, `newFrom`, `rareFrom`) | `js/content/index.js` |

Ids are unique across all content; check with grep before choosing one. Prefixes follow the
file (`qv-` volcanic quirks, `lb-` bond life, `qk-` cube quirks, and so on).

## A fragment

```js
{ id: 'q-unique-id', text: 'Card text, 90 characters at most. {n} is a seeded number.', n: [2, 9],
  tags: ['what-it-provides-or-is'], requires: ['tag'], requiresAny: ['a', 'b'], excludes: ['tag'],
  suits: ['tag'],                                   // weighted up where it fits, down where it doesn't
  danger: 'harsh' | 'lethal', window: [fromDay, toDay], counters: ['caves', 'allies'],
  omens: ['First warning, a full sentence.', 'A worse one.'],      // dangers: required, 1–3
  aggravates: { tag: 'How that fact makes this worse, a full sentence.' },
  escape: 'How you got through it this time, after omens[0].',     // dangers
  aftermath: 'The event you survived and its lasting cost, standalone.',
  hurt: 'How an old injury makes this worse.',                     // abstract dangers so far
  death: 'lowercase, after "Day N: ", names the killer',           // every hazard
  survive: 'lowercase, after "Day 365: "',                         // harsh hazards
  clue: 'Twists: an oddity visible before landing, 90 chars max.', // required on any twist that can kill
  log: 'A quiet diary day, a full sentence.',                      // required on worlds and skies; may be an array of variants
  story: ['Beat one.', 'Beat two.', 'Last beat.'],                 // harmless fragments only, 2–3 beats
  meet: 'Early beat with an ally.', rescue: 'It saves you; must read against ANY danger.', // together
  late: true,                                                      // twist reveal placed after mid-year
  anywhere: true,                                                  // may join abstract planets
  lore: '#thread' | 'codex-entry-id',
  visual: { palette, pattern, glow, atmo, features: ['crack', 'towers', ...] } }
```

- Worlds need `temp`, `pitch` and `visual` (palette plus an existing pattern). Skies need `pitch`
  and `visual.atmo`.
- Templates: `{n}`, `{m}`, `{name}`, `{colour}`, `{stars}` (PIP's rating). Tests catch unfilled ones.
- Trait tags keep planets coherent: `aquatic`, `airborne`, `plants`, `ice`, `snow`, `heat`,
  `weather`, `ground`, `desert`, `tropical`, `day-cycle`. A new theme tag used by Codex goals
  needs a phrase in `THEMES` in `js/codex.js`.
- A planet keeps at most one off-theme quirk (the wildcard), so themed quirks need `requires`,
  `requiresAny` or `suits`.
- `visual.features`: painted `crack`, `sinkhole`, `lights`, `webs`; props `towers`, `spider`,
  `walker`, `flyer`, `wreck`. Only where the text agrees (no towers unless there is a city).
  Review with `dev.html?feat=spider,towers&revealed=1` (`&secret=1` for hints).

## Either-way creatures (`bond`)

In `packs/bonds.js`. Card `text` is neutral. No `danger`, `dooms`, `story` or `log` on the base.

- `likes` and `dislikes`: 2–4 common card tags each, no overlap. One `won[tag]` per like, one
  `lost[tag]` per dislike, saying how that fact turned it.
- `meet`, `tie: { won, lost }`.
- `friend: { tags, log, rescue, survive }`; `foe`: a harsh danger with `counters`, 2+ `omens`,
  `escape`, `aftermath`, `death`, `survive`.
- The twist never tips a bond (it is hidden). Ties stay under 30%, and every creature must go
  both ways somewhere in the sample.

## Rare worlds

Fixed world, sky, twist, name and title; quirks and life are drawn. The twist is a lethal danger
with `counters`, and `favour` weights quirks that provide those counters ×8, so the varying
details decide the year. Keep counter tags off the fixed core. A test holds each to 15–85%
survived. Review with `review.html?rares=1`.

## Modifiers

`{ id: 'm-*', title (≤ 24), text (≤ 90), tuning?, weigh?: [{ cats?, tags?, lore?, by }] }`, in
Brightwell's voice, telling the player what changed. Each must keep survival within 25–60% and
every day at 1–3 survivors.

## New content and old rounds

A round already played must never change. Content added to a pack wrapped in `freshPack()` in
`js/content/index.js` is seen only by rounds on or after `CONTENT.newFrom`. Old rounds see only
`log[0]` and the original `story`. New `log` variants and `stories` are safe for the same reason.

- New fragments in an ungated pack change old rounds: `tests/legacy.test.js` fails. Put them in a
  fresh pack, or ask the user before accepting the change.
- When shipping, `newFrom` (and `rareFrom` for rares) moves to the deploy date, never earlier than
  today. Confirm the date with the user.
