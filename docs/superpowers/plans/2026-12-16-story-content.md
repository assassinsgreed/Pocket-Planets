# Story Content Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let harmless fragments tell 2–3 beat stories across the year, and add ~160 new fragments that use it.

**Architecture:** `buildLog` in `js/fate.js` picks at most one story-bearing fragment per planet (on its own rng fork, so planets without stories keep the same diary rng stream) and places its beats in order. Content goes into the existing content files and packs; no new modules.

**Tech Stack:** Vanilla ES modules, in-browser test harness run headless by `scripts/test.sh`.

**Spec:** `docs/superpowers/specs/2026-12-16-story-content-design.md`

## Global Constraints

- New counts: worlds +9, skies +9, quirks +75, life +37, twists +30.
- `story`: 2–3 non-empty strings, only on fragments with no `danger` and no `dooms`; such fragments also keep `log`.
- At most one story per diary; beats tone `'story'`; diary length stays within today's bounds (4–7 target).
- ~40 new fragments carry `story`; ~15% carry `lore`; ~25% are hazards.
- Tags obey `js/content/rules.js`; worlds have `temp`, `pitch`, `visual.palette` + existing `pattern`; skies have `pitch`, `visual.atmo`.
- Hazards have `death` + `omens`; harsh hazards also `survive`.
- Balance: survival 35–50%, lore 25–45%, no quirk >6%, all quirks reachable, ids unique.
- British spelling, plain concrete sentences, second person in diary lines. No copying HelmetSimulations' planets.

## Review Focus

- A story fragment that is also the twist: its single twist `log` must not appear alongside its beats (no near-duplicate). Test in Task 1.
- A very short year (death on day 2–10): beats that don't fit are dropped from the end, order preserved, none on the final day. Test in Task 1.
- A story fragment that is the cause of death cannot happen (stories are hazard-free), but a story fragment whose `survive` closes the year must still show its beats before day 365. Covered by the in-order/before-end test in Task 1.
- Story beats containing templates (`{name}`, `{n}`) are filled. Test in Task 1.
- Dead-on-arrival (`end === 1`): no beats, no crash. Test in Task 1.

---

### Task 1: Story beats in the diary

**Files:**
- Modify: `js/fate.js` (`buildLog`)
- Test: `tests/gen.test.js`, `tests/balance.test.js`

**Produces:** fragment field `story: string[]`; diary entries `{ day, text, tone: 'story' }`.

- [ ] **Step 1: Write failing tests** in `tests/gen.test.js`:
  - `fate: a story's beats appear in order before the last day`: fragments `[{ id: 's', log: 'L', story: ['B1 {name}', 'B2', 'B3'] }]`, seeds 1–40, ctx `{ name: 'Zed' }`. Assert texts `B1 Zed`, `B2`, `B3` each appear once, days strictly increasing, all `< 365`, tone `'story'`, and `'L'` absent.
  - `fate: only one story per diary`: two story fragments; assert entries with tone `story` all come from one fragment.
  - `fate: a twist with a story shows its beats, not its log`: twistId = story fragment id; assert `'L'` absent, beats present.
  - `fate: short years drop late beats, keep order`: story + `{ id: 'd', danger: 'lethal', window: [6, 6], death: 'x', omens: ['o'] }`; assert story days ascending and `< 6`, and their texts are a prefix of the beats.
  - `fate: dead on arrival has no beats`: lethal window `[1, 1]`; assert no `story` tone, no throw.
  - Across the generated `days`: every diary has at most one story fragment's beats and `log.length <= 8`.
- [ ] **Step 2: Schema test** in `tests/balance.test.js`: `story fragments are harmless and have 2–3 beats` — for every fragment with `story`: no `danger`, no `dooms`, `Array.isArray`, length 2–3, all non-empty strings, and has `log`.
- [ ] **Step 3: Run** `bash scripts/test.sh` — new fate tests FAIL.
- [ ] **Step 4: Implement** in `buildLog`, after death omens and the "other dangers" block, before the twist line: pick `storyFrag = srng.pick(fragments.filter(f => f.story && f !== cause))` with `srng = rng.fork('story')` (only when candidates exist). Place beat `i` of `k` wanting day `round(2 + (end-3) * (i+1)/(k+1)) ± srng.int(-3,3)`, claimed in `[prev+1, end-1]`; stop at the first beat that can't be claimed. Skip the twist single line when twist === storyFrag; exclude storyFrag from `calm`.
- [ ] **Step 5: Run** `bash scripts/test.sh` — ALL PASS.
- [ ] **Step 6: Commit** `feat: story beats let harmless fragments unfold over the year`.

### Task 2: New worlds and skies (9 + 9)

**Files:** Modify `js/content/worlds.js`, `js/content/skies.js`.

- [ ] **Step 1:** Write 9 worlds and 9 skies per Global Constraints; ~3 of each with `story`, at most 2 hazards each.
- [ ] **Step 2:** Run `bash scripts/test.sh` — ALL PASS (size targets unchanged yet).
- [ ] **Step 3: Commit** `content: nine worlds and nine skies with stories`.

### Task 3: New quirks (75)

**Files:** Modify `js/content/packs/{hot,wet,strange}.js`, `js/content/quirks.js` (theme-neutral).

- [ ] **Step 1:** Write 75 quirks; ~18 with `story`, ~18 hazards, ~11 with `lore`.
- [ ] **Step 2:** Run tests — ALL PASS (watch "no quirk >6%", "every quirk reachable").
- [ ] **Step 3: Commit** `content: 75 quirks`.

### Task 4: New lifeforms (37)

**Files:** Modify packs' `life` arrays and/or `js/content/life.js`.

- [ ] **Step 1:** Write 37 lifeforms; ~10 with `story`, ~9 hazards, ~5 with `lore`.
- [ ] **Step 2:** Run tests — ALL PASS.
- [ ] **Step 3: Commit** `content: 37 lifeforms`.

### Task 5: New twists (30) and codex entries

**Files:** Modify packs' `twists` arrays and/or `js/content/twists.js`; `js/content/lore.js` if new codex entries.

- [ ] **Step 1:** Write 30 twists; ~8 with `story`, ~8 hazards (`dooms` or `danger`), ~6 with `lore`. Any new codex entry fits the lore bible and is reachable.
- [ ] **Step 2:** Run tests — ALL PASS.
- [ ] **Step 3: Commit** `content: 30 twists`.

### Task 6: Balance and size targets

**Files:** Modify `tests/balance.test.js` (size targets), `js/content/index.js` (`loreWeight`, chances) only if needed.

- [ ] **Step 1:** Raise size targets to worlds 39, skies 39, quirks 326, life 159, twists 130.
- [ ] **Step 2:** Run `bash scripts/test.sh`; read the metrics line. If survival or lore is out of range, tune `loreWeight`/`harshRisk`/weights and rerun until ALL PASS.
- [ ] **Step 3: Commit** `test: size targets for the story expansion`.
