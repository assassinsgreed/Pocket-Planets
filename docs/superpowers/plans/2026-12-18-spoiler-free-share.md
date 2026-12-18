# Spoiler-free Share Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Shares tell how you did without telling which planet you picked.

**Architecture:** `yearRow(survived, deathDay)` in `js/share.js` returns 12 month cells (`'live' | 'dead' | 'none'`). `shareText` turns them into emoji, and `drawShareCard` turns them into pixel blocks. The card draws a fixed shrouded planet in place of the rendered one.

**Tech Stack:** Plain ES modules, canvas 2D, in-browser tests (`scripts/test.sh`).

**Spec:** `docs/superpowers/specs/2026-12-18-spoiler-free-share-design.md`

## Global Constraints
- Nothing in the text or card may identify today's planet: no slot, name, planet art or rare line.
- Death month = `min(11, floor((deathDay - 1) / 365 * 12))`. Emoji: 🟩 lived, 🟥 death month, ⬛ rest.

## Review Focus
- Day 1 death: first cell 🟥, no 🟩.
- Day 365 death (died on the last day): last cell 🟥, 11 🟩.
- A planet name or rare title passed in by an old caller must not leak into the text.
- A long modifier title on the card must still fit (the existing text shrink handles it).

---

### Task 1: Text

**Files:** Modify `js/share.js`, `tests/state.test.js`

**Interfaces:** Produces `yearRow(survived: boolean, deathDay: number|null) => ('live'|'dead'|'none')[12]` and `shareText({ dayNo, survived, deathDay, streak, rate, url, modifier = null }) => string`. `ROMAN` stays exported.

- [ ] Replace the four existing `share:` tests with: win text `'Pocket Planets #42 🪐\n🟩×12 survived 365 days\nStreak 3 · 64% overall\nhttps://x.io/pp/'`; loss on day 147 `'🟩🟩🟩🟩🟥⬛⬛⬛⬛⬛⬛⬛ died on day 147'`; modifier line `★ Solar Maximum` before the streak line; `yearRow` at days 1, 31, 32, 365 → death index 0, 0, 1, 11; text with `name`/`rare`/`slot` passed never contains them or "Rare" or "Picked".
- [ ] Run `scripts/test.sh state`. It should fail.
- [ ] Implement it, then run again. It should pass.

### Task 2: Card and app

**Files:** Modify `js/sharecard.js`, `js/ui/app.js`, `tests/ui.test.js`

**Interfaces:** `drawShareCard({ dayNo, survived, deathDay, streak, modifier?, site? })`; consumes `yearRow`.

- [ ] Update the card test so it passes no planet or name, still 1200×632 with chunky blocks. Add: the block row's first cell is the green colour and the death cell is red, read from the pixels.
- [ ] Draw a shrouded disc (dark fill, rim light, big "?") at the old planet spot. Name line `PLANET ???`, plus 12 blocks under DIED ON / DAY N. Drop the `renderSoft` import.
- [ ] In `share()`, drop slot, name, planet and rare from both calls. Alt text becomes `Share card: survived 365 days` / `died on day N`.
- [ ] Run `scripts/test.sh` (all). Everything should pass. Commit.
