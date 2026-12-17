# Creature bonds: design

Date: 2026-12-17
Status: approved; built (first pass), iterating

## Intent

Diaries are mostly player against environment. Creatures are either a threat
(warnings, then an escape or a death) or a one-line sighting, so after a while
every year reads the same. The user wants the surveyor to have relationships
with the planet's flora and fauna: helping them, being helped, falling out. These
relationships **matter to how the year ends**, and they add flavour to the
story the diary tells.

This follows the content direction: a planet's facts should matter to the outcome,
and a careful player who reads the pick card should be rewarded.

## What exists today

- Survival already depends on creatures. Dangers list `counters` tags
  (`allies`, `food`, `warmth`, …), and fragments that carry those tags save
  you. The results screen credits them ("SAVED YOU"). But the diary never
  shows the creature helping: the mid-year line is the danger's own `escape`,
  written as the surveyor acting alone.
- The best interactions so far are story beats (`story: [...]`): splinting a
  bird's wing, levering a boulder back to the stone shepherd. A diary shows at
  most one story.
- Danger threads get up to two side-plots per diary. Friendly creatures get
  none.

## Goals

1. **Allies show up.** When a fragment's tag counters a danger, and that fragment
   is a creature (or person) with bond lines, the diary shows you meeting it early
   in the year, and later it steps in, in place of the solo `escape`.
2. **Either-way creatures.** A new kind of fragment whose relationship with
   you goes one way or the other. As a **friend** it counts as a counter, like
   an ally. As a **foe** it is a harsh danger. **The other facts on the planet
   decide which**, so a player who reads the card can predict it.
3. The results screen explains bonds: who you befriended, who you fell out
   with, and which facts tipped it.

## Non-goals

- No player choices during the year. The player still only picks the planet.
  The "choice" in the diary is the surveyor's, and it follows from the facts.
- No new UI screens or planet visuals. New lines are ordinary diary entries,
  and the results screen gets new chip labels.
- No change to how many fragments a planet has, or to the 9-entry diary cap.

## Anti-goals

- **Random outcomes dressed as relationships.** If nothing on the planet bears on
  a creature, a coin flip decides it, but that must be the exception, not the
  usual case.
- **Bonds that contradict the card.** A creature that loves `food` turning
  hostile on a planet full of food.
- **A danger badge that gives away a foe.** The pick card describes the
  creature neutrally either way.
- **Shifting the balance:** survival stays at 35–50% per planet, and PIP stays
  at 52–62%.
- **Twee.** The friend version shouldn't always be cute. Some friends are
  unsettling, and some foes are sad rather than monstrous.

## Approaches

1. **Allies show up only.** The diary narrates existing counters, and odds are
   unchanged. Cheap, with no balance risk, but relationships only ever help.
2. **Allies show up, plus either-way creatures (chosen).** Relationships cut
   both ways and add suspense. Costs a change to how fate is decided and
   content written in two versions.
3. **Allies show up, plus dangers you can win over.** Dangers get a "tame"
   ending. Mostly a rewording of 1, because a counter still decides it. Its
   best ideas can be written as either-way creatures within 2.

The user picked 2. On what decides friend or foe, the user picked **the other
facts on the planet** over a dice roll nudged by those facts.

## Design

### 1. Allies show up

New optional fields on any fragment that carries a counter tag:

- `meet: string`: an early diary beat where you first deal with it (you feed
  the grazers, the drone fixes your boot, the sled-beast follows you home).
- `rescue: string`: the mid-year line where it saves you. It must read sensibly
  against **any** danger, because it isn't written per danger. Example: *"The
  sled-beasts plant themselves between you and it, growling, until it goes."*

In `buildLog`, for a danger that is neutralised by a counter, find the
providing fragment with the existing `counterSource` logic. If that fragment
has `rescue`:

- the danger's thread is `omens[0]` → `rescue` (tone `'rescue'`), in place of
  `omens[0]` → `escape`;
- its `meet` line goes before the omen (tone `'bond'`), at least a week
  earlier.

**An ally that saved you always appears** (builder's call, from the user's
complaint that allies never show). Today a countered danger reaches the diary
only if the random pick of two side-plots happens to choose it. Instead:

- If any danger this year was neutralised by a fragment with `rescue`, one such
  thread (meet → omen → rescue) is **guaranteed**. It is placed before the
  random side-plots, and it outranks an ordinary `story` and quiet days. It
  does not outrank the twist's line or an either-way creature's thread (and
  when the either-way creature is itself the saving friend, the two threads are one:
  its `meet` is shared).
- One ally thread per diary.
- A danger with no `omens` gets meet → rescue only.

**When the countered danger closes the year** (it is `outcome.endFragment`,
which `decide` prefers today): the ally gets the last word. `decide` prefers the
saving fragment's `survive` line over the danger's when the saver has
`rescue`. The diary shows meet, the danger's omens, then the `rescue` as the
last entry before day 365, then the ally's `survive` (or the danger's, if the
ally has none).

Content: add `meet` and `rescue` to the creature and people fragments that
carry counter tags (`allies`, and creature fragments with `food`/`warmth`).
Place fragments like `outpost` and `caves` don't get them.

### 2. Either-way creatures

A fragment with a `bond` field:

```js
{ id: 'l-proud-grazers', tags: ['ground'], excludes: [...],
  text: 'Long-necked grazers that remember every face they have seen.',   // neutral, on the card
  bond: {
    likes: ['food', 'plants'],       // facts that win it over
    dislikes: ['noisy', 'luring'],   // facts that put it off
    meet: 'A grazer walks right up to the dome and studies your face for an hour.',
    won: { food: 'You share your tomato with the grazers. The old one remembers.', … },  // per liked tag
    lost: { noisy: 'The racket here spooks the herd, and they decide it is your fault.', … },
    tie: { won: '…', lost: '…' },    // when nothing on the planet leans either way
    friend: { tags: ['allies'], rescue: '…', log: '…', survive: '…' },
    foe: { danger: 'harsh', window: [..], counters: [..], omens: [..], escape: '…',
           aftermath: '…', death: '…', survive: '…' },
  } }
```

**Resolving it.** `resolveBond(f, fragments, rng)` scores the tags of the
*other card-visible* fragments on the planet (world, sky, quirks, life; **not
the twist**, which is hidden until you land, so it can't tip a bond the player
was meant to be able to read; builder's call): each such fact counts +1 for every liked tag it
carries and −1 for every disliked one, so two sources of food sway it more than one. (Built
this way after counting each tag once left 38% of bonds to a coin flip.) A positive score makes it a friend and a
negative one a foe. A score of 0 is a coin flip, drawn from the fate rng so the
planet is deterministic. The deciding tag is the first liked tag present for a
friend, or the first disliked tag for a foe, so the diary can say why.

**Using it.** `evaluateFate` resolves the bond first, and then works on a list
where the creature is replaced by a resolved fragment with the same id:

- friend: the creature's base fields plus `friend` (its tags join the planet's
  tags, so it counters dangers like any ally), with `meet`/`rescue` as in
  section 1;
- foe: the creature's base fields plus `foe` (a harsh danger with its own
  omens and endings).

`decide`, `threats` and `buildLog` then run unchanged on that list, apart from
the diary additions below. `assessFate` resolves the same way. On a score of 0
it assumes foe, because it rolls no dice.

**Pick card.** The card shows the base `text` with no danger badge either way.
Tags in `likes`/`dislikes` don't count as the creature's own tags. They are
only read from other fragments.

**Card visibility.** Today a harmless quirk that counters or worsens a danger
always stays on the card (`matters` in `generatePlanet`). Extend this: a quirk
whose tags appear in a bond creature's `likes` or `dislikes` also stays on the
card, so the facts that decide the bond can always be read.

**Diary.** An either-way creature tells its own thread, and it takes the
planet's story slot (it outranks an ordinary `story`):

1. `meet`, early (day 3–40), tone `'bond'`, and a few weeks before the turn;
2. the turning line, `won[tag]` or `lost[tag]` (or `tie`), mid-year, tone
   `'bond'`;
3. then as a friend: its `rescue` if it countered a danger this year,
   otherwise its `log` as a quiet day. Its `survive` line can close the year
   like any fragment's. As a foe: its omens and endings, through the existing
   danger code.

**Where they live.** 16 lifeforms and 6 quirks, together in their own pack,
`js/content/packs/bonds.js`, so they can be reviewed side by side. A planet has
at most one either-way creature: the generator's compatibility check rejects a
second `bond` fragment.

### 3. Results screen

`explain` gains `bonds: [{ creature, way: 'friend'|'foe', by: fragmentId|null }]`,
where `by` is the fragment that tipped it (`null` on a coin flip). In
`ui/explain.js`:

- a chip on the creature: `BEFRIENDED YOU` / `FELL OUT WITH YOU` (compare view:
  `WOULD BEFRIEND YOU` / `WOULD FALL OUT WITH YOU`);
- a chip on the tipping fact: `WON IT OVER` / `PUT IT OFF`;
- a friend that saves you also gets the existing `SAVED YOU` chip through
  `explain.saved`, and a foe that kills you gets `KILLED YOU`.

Help: the "How the year goes" page gains one paragraph on creatures that can
go either way, naming the `WON IT OVER` / `PUT IT OFF` labels.

### Incident Register

A foe that kills you is a death like any other, so it belongs in the Incident
Register. `kills(f)` in `js/register.js` also counts fragments with `bond`
(their foe version is harsh). Incident numbers already come from position in
the content, and any new danger shifts them, so this adds no new concern.

**Base branch** (builder's call): the Incident Register is still in progress on
`incident-register`, so this work branches from it once that work is committed,
or from `main` after it merges.

### Content

- About 24 either-way creatures: ~18 lifeforms and ~6 quirks, spread across the
  base files and the themed packs. Each has 2–4 `likes`, 2–4 `dislikes`, and a
  `won`/`lost` line for each.
- `likes`/`dislikes` use tags that are common on cards, so most creatures resolve by
  the facts rather than by a coin flip (aim for under 30% ties across a
  sample).
- `meet` + `rescue` on the existing creature and people fragments with
  counter tags.
- Writing style as in the existing files: plain, concrete, second person,
  short sentences, British spelling. Tone mixed: some funny, some eerie, some
  sad.

### Tests

- Schema: `bond` has non-empty `likes`/`dislikes`, a `won` line per liked tag
  and a `lost` line per disliked tag, a `tie`, and a valid `friend` and `foe`.
  `foe` follows the harsh-hazard rules (`death`, `omens`, `survive`). A
  fragment with `rescue` has `meet`.
- Resolution: likes beat dislikes, ties flip deterministically, and
  `assessFate` agrees with `evaluateFate` whenever the score isn't 0.
- Allies: whenever a fragment with `rescue` neutralised a danger, its rescue
  appears in the diary, after its `meet`.
- Register: a foe death is listed in the register.
- Diary: `meet` comes before the turning line, which comes before any
  rescue/omens. A rescue replaces the escape, and nothing repeats. The diary
  stays within its bounds.
- Card: a quirk that decides a bond is never hidden.
- Balance: survival stays at 35–50%, PIP at 52–62%, ties under 30%, and every
  either-way creature resolves both ways somewhere in the sample.
- All existing tests pass (`scripts/test.sh`).

## Left to the builder

- The creatures, their likes and dislikes, and all wording, within the goals
  and anti-goals.
- Exact day ranges and spacing for bond beats.
- Weight or `lifeChance` tuning to keep the balance tests green.
- Whether a diary that has both an ally rescue and a bond thread drops the
  ally's meeting when space is short (the bond thread has priority).
