# Story content expansion: design

Date: 2026-12-16
Status: draft, awaiting approval

## Intent

Grow the handwritten fragment library by about 30%, and make planets tell
stories rather than just describe themselves.

The inspiration is HelmetSimulations' planet shorts. What works there is that
each planet feels like a story: the world and what happens on it are
inventive, but they make sense by their own rules and the setting. The
reference example is a weeping stone giant. Its tears form the rivers that
people settle along, and once a night it stops crying to look at another
planet, where its child was lost. It is strange, it gives the planet a
history, and it leaves one question open.

Today a harmless fragment gets exactly one diary line all year, and only hazards
get a sequence of warnings. So a benign story like the giant can't unfold over
the year. This change adds that ability and the content that uses it.

## Goals

- **About 160 new fragments**, in proportion to the current library:

  | Kind | Now (with packs) | New |
  |---|---|---|
  | worlds | 30 | 9 |
  | skies | 30 | 9 |
  | quirks | 251 | 75 |
  | life | 122 | 37 |
  | twists | 100 | 30 |

- **Stories, not facts.** Each new fragment implies that something is going on
  (a history, a cause, an unanswered question) and its diary lines move it
  forward.
- **Make sense on their own terms.** Inventive, but consistent within the
  fragment and with the setting: Brightwell's corner-cutting, PIP, the Former
  Tenants' still-running machines, the Driftfolk.
- **Variety of tone.** Roughly a third noticeably stranger than today's library;
  the rest at today's level of strangeness. Some funny, some eerie, some sad.
- **Multi-beat stories.** A fragment can carry 2–3 ordered diary beats that are
  spread through the year, so a harmless story builds.
- **Both kinds of lore.** Many planets get self-contained lore, a mystery that
  belongs only to that planet. A minority tie into the existing threads.

## Non-goals

- No new planet visuals: new worlds and skies reuse the existing texture patterns
  and visual fields.
- No linking between fragments (for example, a world and a twist written as one
  story). Considered and dropped: it would require reworking how fragments are
  picked.
- No UI changes. Story beats are ordinary diary entries.

## Anti-goals

- Random surrealism with no logic behind it ("the sky is a spoon").
- Every new entry sounding the same, or all pitched at maximum weirdness.
- Lines that state a mystery instead of showing it ("There is a strange secret
  here.").
- Copying HelmetSimulations' own planets or creatures, including the giant
  example. It sets the target quality and is not to be reused.
- Shifting the balance: survival, lore share and quirk frequency must stay in
  their tested ranges.

## Constraints

- Fragment schema stays as today (`id`, `tags`, `text`, `log`, `omens`,
  `danger`, `window`, `counters`, `death`, `survive`, `requires`,
  `requiresAny`, `excludes`, `lore`, `weight`, `pitch`, `visual`, `n`/`m`).
  Templates `{n}`, `{m}`, `{name}`, `{colour}` work as today.
- Tags must respect [rules.js](../../../js/content/rules.js). Air and temperature
  tags on worlds and skies follow the conventions in those files.
- Every new world has `temp`, `pitch` and a `visual` with a palette and one of the
  existing patterns. Every new sky has `pitch` and `visual.atmo`.
- Every hazard (`danger` or `dooms`) has `death` and `omens`. A `harsh` hazard
  also needs `survive` and usually `counters`.
- Balance tests ([tests/balance.test.js](../../../tests/balance.test.js)): survival
  35–50% per planet, lore on 25–45% of planets, no quirk on more than 6%,
  every quirk reachable, ids unique, size targets met.
- Writing style matches the existing files: plain, concrete, second person in
  diary lines, short sentences, British spelling (`colour`).

## Approaches

- **A. Content only.** Each story fits in a description plus one diary line. No
  risk, but harmless stories can't build over the year.
- **B. Content plus story beats (chosen).** A small change to the diary builder
  lets a harmless fragment carry 2–3 ordered beats. Picked because it lets a
  planet tell a story across a year, at the cost of a small, well-tested code
  change.
- **C. Linked fragments.** Dropped. Fragments written as pairs would need the
  picking logic reworked, and B gets most of the effect.

## Decided

### Story beats (engine)

- New optional field `story: string[]` (2–3 beats) on any fragment **without**
  `danger` or `dooms`, since hazards already tell their story through `omens`.
  Beats use the same templates as other text.
- A fragment with `story` still has `log`. The log line is used when its beats
  aren't shown.
- **At most one story per planet.** In `buildLog`, if a chosen fragment has a
  `story` (and isn't the cause of death), pick one at random with the diary's
  random number generator. Place its beats in order on days spread evenly over
  `[2, end - 1]`, with a little jitter, using the existing `claim`. Beats that
  don't fit (because of a very short year) are dropped from the end, never
  reordered.
- Beats count toward the diary's existing 4–7 entry target and use tone
  `'story'`. Diary entries get their tone as a CSS class, and `calm` has no
  rule in `style.css`, so `'story'` needs no CSS and looks like `calm`.
- The twist's guaranteed line and the death omens keep priority over story beats
  when choosing days.

### Content

- About 40 of the 160 new fragments carry `story`.
- About 15% of new fragments carry a `lore` link, roughly today's rate. New
  codex entries may be added to existing threads where new fragments establish
  something. Any new entry must be consistent with the lore bible at the top of
  [lore.js](../../../js/content/lore.js).
- Hazards among the new fragments stay at about today's share (about a quarter),
  with a similar `lethal`/`harsh` mix. Retune `loreWeight` or weights only if
  balance tests drift.
- **Placement:** new worlds go in `worlds.js` and new skies in `skies.js`.
  Quirks, life and twists go in whichever themed pack fits (`hot`, `wet`,
  `strange`), or in `general.js` or the base files if they're theme-neutral.

### Tests

- A new fragment-schema test: `story` only on fragments without `danger` or
  `dooms`, with 2–3 non-empty beats.
- A diary test: when a story is shown, its beats appear in order, before the final
  day, with no duplicates, and the diary stays within its length bounds.
- At most one fragment's story appears per diary.
- Raise the size targets in the balance test to the new counts.
- All existing tests keep passing (`scripts/test.sh`).

## Left to the builder

- The specific stories, names and wording, within the goals and anti-goals
  above.
- The exact spacing and jitter for beat days.
- Which pack each fragment lands in.
- Any `loreWeight` or weight tuning needed to keep the balance tests green.
