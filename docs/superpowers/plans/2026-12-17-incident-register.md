# Incident Register Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record every death the player triggers in an Incident Register (an Album tab), and make the Codex unlock only from the planet the player picked.

**Architecture:** `commitPick` (js/game.js) already writes history and Codex unlocks. It gains a register write under a new `pp.register` storage key, and only the picked planet's lore is passed to `resolveLoreUnlocks`. A new `js/register.js` lists the fragments that can kill you (the catalogue) and groups a record for display. A new `js/ui/register.js` draws the tab, and `openAlbum` gets Planets | Incidents tabs.

**Tech Stack:** Plain ES modules, no build. Browser tests through `tests/harness.js`, run with `bash scripts/test.sh [file]`.

**Spec:** docs/superpowers/specs/2026-12-17-incident-register-design.md

## Global Constraints

- Storage errors must never stop the game (same rule as the rest of `js/storage.js`). A corrupt `pp.register` reads as `{}`.
- Recording a death must not change any planet or fate: it only reads `fate.causeId`, `fate.day`, `fate.line`.
- Phone baseline 412 × 915: no horizontal scrolling. Press Start text ≥ 10px, tap targets ≥ 44px.
- Only deaths on the **picked** planet count (daily and endless). Other planets' deaths never record.
- Codex entries already unlocked stay unlocked. Nothing migrates and nothing is removed.
- No backfill of old deaths. The register starts empty.
- Copy: register heading `INCIDENT REGISTER · {found}/{total}`. Kind groups `WORLDS`, `SKIES`, `QUIRKS`, `LIFEFORMS`, `TWISTS`, each with `{found}/{total}`. Locked ones are summed as `{n} unrecorded`. Reveal chip: `NEW INCIDENT: #{num}`. Tabs: `Planets` | `Incidents`.

## Review Focus

- **A reload after a death:** `commitPick` returns early with `fresh: false`. It must not count the death twice or show the chip again. (Test in Task 2.)
- **The same death in endless and daily:** the count goes up, and the first-time text, planet and date are kept. (Test in Task 2.)
- **Corrupt or hand-edited `pp.register`** (an array, entries missing fields): reads as `{}` or drops bad entries, and the game still records. (Test in Task 2.)
- **A cause id no longer in the content** (removed fragment): it is skipped by the view and doesn't break the totals. (Test in Task 2, on `groupRegister`.)
- **Two tabs picking the same day:** the second tab's `commitPick` resolves to the first pick (existing behaviour), so no second death records. Covered by the reload test because it takes the same early return.

---

### Task 1: The Codex unlocks only from your pick

**Files:**
- Modify: `js/game.js` (`commitPick` and its doc comment)
- Modify: `js/ui/help.js:72`, `README.md:8`
- Test: `tests/game.test.js`

**Interfaces:**
- Produces: `commitPick(round, slot, store, content)` keeps its signature. `newLore` now contains only unlocks from `round.planets[slot]`.

- [ ] **Step 1: Replace the test** `daily: lore from all four revealed planets unlocks` with `daily: only the picked planet's lore unlocks`. Use the same 30-date loop, picking slot `d % 4`, and assert `out.newLore.length === r.planets[d % 4].loreIds.length` (a fresh store, so each link unlocks one entry). Add `codex: entries already unlocked stay unlocked`: a store whose backend has `pp.codex` = `'["pip-1","tenants-1"]'`, after a commitPick, `store.codex()` still includes both. The existing `endless:` test (codex length equals the sum of unlocks) stays as it is.
- [ ] **Step 2: Run** `bash scripts/test.sh game`. Expected: FAIL on the new picked-only test.
- [ ] **Step 3: Implement.** In `commitPick`, pass `[round.planets[slot]]` to `resolveLoreUnlocks`. Update the doc comment ("Lore from the picked planet unlocks, whether you lived or died").
- [ ] **Step 4: Copy.** help.js:72 becomes: `'Lore from the planet you pick fills your ', b('Codex'), ', whether you live or die there. Each story unlocks in order, and the Codex hints at where its next entry turns up.'` In README.md:8, replace the second sentence with: "Pick a lore planet and its lore is added to your Codex, whether you survive or not."
- [ ] **Step 5: Run** `bash scripts/test.sh`. Expected: all PASS. If a balance test asserts the lore unlock rate, it measures planets carrying lore, which is unchanged.
- [ ] **Step 6: Commit** `Codex: lore unlocks only from the planet you picked`.

### Task 2: Register data: the catalogue, storage, and recording in commitPick

**Files:**
- Create: `js/register.js`
- Modify: `js/storage.js` (KEYS, two methods), `js/game.js` (`commitPick`)
- Test: `tests/state.test.js` (storage), `tests/game.test.js` (commitPick and catalogue)

**Interfaces:**
- Produces (js/register.js):
  - `KINDS`: `[['world','WORLDS','worlds'], ['sky','SKIES','skies'], ['quirk','QUIRKS','quirks'], ['life','LIFEFORMS','life'], ['twist','TWISTS','twists']]` (kind, label, CONTENT key).
  - `killers(content = CONTENT) → { id, kind, num }[]`: every fragment with `danger` `'harsh'` or `'lethal'`, or `dooms: true`, in KINDS order then content order. `num` is a 1-based position in that list (the incident number, shown as `#031` with 3-digit zero padding).
  - `groupRegister(record, content = CONTENT) → { found, total, groups: [{ kind, label, found, total, entries: [{ id, num, ...recordEntry }] }] }`. Entries are newest first by `seq`. Ids not in the catalogue are ignored and not counted in `found`.
- Produces (store):
  - `store.register() → { [causeId]: { text, name, date, day, mode, count, seq } }`. Read from `pp.register`. Not an object → `{}`. Entries missing a string `text`/`name`/`date` or an integer `count` are dropped.
  - `store.recordDeath(causeId, { text, name, date, day, mode }) → boolean`: true if this cause is new (writes with `count: 1, seq: <number of entries + 1>`). Otherwise it bumps `count` and returns false. The first-time fields are never overwritten.
- Produces (game): `commitPick` returns `{ fate, newLore, newIncident, fresh }`. `newIncident` is the cause id when this pick recorded a first-time death, else `null` (also `null` on the early `fresh: false` return). `text` is `fate.line` without its `Day N: ` prefix. `date` is `round.seedKey`'s date part for daily and `round.runId` for endless, both YYYY-MM-DD.

- [ ] **Step 1: Storage tests** (state.test.js): `register: first death records, repeats only count` (recordDeath twice with different names → first returns true, second false; `count` 2; `name` is the first). `register: corrupt pp.register reads as empty and still records` (`'[1,2]'`, then `'{"x":{"text":1}}'` → `{}`; recordDeath works after). `register: a throwing backend falls back to memory` (recordDeath returns true).
- [ ] **Step 2: Game tests** (game.test.js): find a dated round whose some slot dies (search `generateDay` over dates, as other tests do). `register: a death on your pick records once; a reload does not count it again` (newIncident equals `fate.causeId`, `count` 1. Then `startDaily` again plus commitPick gives `newIncident` null and `count` still 1). `register: a survived pick and other planets' deaths record nothing` (pick a surviving slot on a day where another slot dies → `store.register()` is `{}`). `register: endless deaths count, repeats bump count` (two stores share one backend: an endless death and then the same cause again → count 2, newIncident null the second time). `register: catalogue covers every killing fragment, once` (`killers()` ids are unique, and every `fate.causeId` seen over 200 generated days is in it). `register: groupRegister counts per kind and skips unknown ids`.
- [ ] **Step 3: Run** `bash scripts/test.sh state` and `bash scripts/test.sh game`. Expected: FAIL (missing module and methods).
- [ ] **Step 4: Implement** `js/register.js`, the store methods (key `register: 'pp.register'`), and the commitPick change (record only when `!fate.survived && fate.causeId`).
- [ ] **Step 5: Run** `bash scripts/test.sh`. Expected: all PASS.
- [ ] **Step 6: Commit** `Incident Register: record the deaths you trigger`.

### Task 3: The Incidents tab, the reveal chip, and a debug switch

**Files:**
- Create: `js/ui/register.js`
- Modify: `js/ui/album.js` (`openAlbum` gains tabs), `js/ui/app.js` (doPick → renderJourney → renderReveal pass `newIncident`; Album button; debug switch), `css/style.css`, `docs/DEVELOPMENT.md` (debug table, UI section)
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes: `groupRegister`, `store.register()` from Task 2.
- Produces: `renderRegister(grouped) → HTMLElement` in js/ui/register.js. `openAlbum(modal, entries, grouped, { tab = 'planets' } = {})`.

- [ ] **Step 1: UI tests.** `register view: heading, groups and unrecorded counts`: render from a grouped object with one twist entry (count 2), and assert the text contains `INCIDENT REGISTER · 1/`, `TWISTS 1/`, `×2`, the death text, and `unrecorded`. `register view: empty register says how to fill it`: the text contains `Die somewhere new`. `album: tabs switch between planets and incidents`: openAlbum on a `<dialog>` appended to `document.body` (removed at the end; `showModal` needs it connected) with `{ tab: 'incidents' }`. The Incidents tab has `aria-selected="true"`, and clicking Planets shows `ALBUM ·`.
- [ ] **Step 2: Run** `bash scripts/test.sh ui`. Expected: FAIL.
- [ ] **Step 3: Implement the view.** Each recorded entry is a row: `#031`, `Day {day} · {name}`, `×{count}` when count > 1, the text, and `fmtDate(date)` (from js/album.js). Each group ends with `{n} unrecorded` when n > 0. Empty-state line: `Nothing recorded yet. Die somewhere new and Brightwell will file the paperwork.` Groups with nothing found still show their heading and the unrecorded line, so the totals are visible.
- [ ] **Step 4: Implement the tabs.** Two `role="tab"` buttons above the panel content. Planets is the current grid view and Incidents the register. The current tab survives returning from an entry (`◀ Album` goes back to the Planets grid). The Album button and `?debugAlbum` open on Planets. A new `?debugRegister=1` opens on Incidents and, if the register is empty, fills a memory-only copy with the deaths of the last 12 days' slot `d % 4` (as debugAlbum does), so there's something to look at.
- [ ] **Step 5: Reveal chip.** `doPick` passes `newIncident` through `renderJourney` to `renderReveal(animate, newLore, newIncident)`. When it is set, add a chip in the same `.newlore` row as the Codex chip: `NEW INCIDENT: #031`, which opens the album on Incidents. Only one `play('codex')` plays when both chips show.
- [ ] **Step 6: Run** `bash scripts/test.sh`. Expected: all PASS.
- [ ] **Step 7: Look at it on the phone baseline.** Run `bash scripts/shot.sh "phone.html?debugRegister=1" register.png 560,940`, and the same with `debugPick` on a slot that dies, for the chip. Check: no overflow report, rows wrap inside 412px, chips readable. Do the same at desktop width with `index.html?debugRegister=1`.
- [ ] **Step 8: Docs.** Add `?debugRegister=1` to the DEVELOPMENT.md table, and one bullet under "The UI" for the register (`pp.register`, catalogue from `js/register.js`). Add a README Features line: "An Incident Register of every way you've died, in daily or endless."
- [ ] **Step 9: Commit** `Incident Register: album tab, reveal chip, debug switch`.
