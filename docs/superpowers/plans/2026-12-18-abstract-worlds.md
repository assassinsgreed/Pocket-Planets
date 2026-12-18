# Abstract Worlds and Variety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Abstract worlds (six non-sphere shapes, 1 in 10 planets, closed content rules) plus a variety pass on ordinary planets, all gated behind one start date so played days never change.

**Architecture:** New content is marked `since` and filtered out for rounds dated before `CONTENT.newFrom`. Abstract worlds live in `content.worlds` tagged `abstract`; a per-slot seeded roll picks from them. Shapes are triangle lists built in `js/render/shapes.js`, drawn by both the WebGL and software renderers.

**Tech Stack:** Plain ES modules, WebGL1, headless-Edge test harness (`scripts/test.sh`).

**Spec:** `docs/superpowers/specs/2026-12-18-abstract-worlds-design.md` (decisions log: `…-abstract-worlds-decisions.md`)

## Global Constraints

- `text` and `clue` ≤ 90 chars; every danger has omens, `death`, `escape` or `aftermath`; every killing twist has a clue.
- A round whose seed date is before `newFrom` generates byte-for-byte as before this work.
- Balance: survival 35–50%, PIP top pick 52–62%; each abstract world survived on 15–85% of seeds.
- Every abstract shape draws in WebGL and in `renderSoft` (album thumbnails).
- Phones: no new layout; 412 px frame stays free of overflow.

## Review Focus

1. A pre-launch day (daily, endless, modifier day) must generate identically: pinned by a hash test (Task 1).
2. Two abstract slots in one round never share a world; with the pool exhausted it falls back to ordinary (Task 2).
3. No ordinary fragment reaches an abstract planet unless `anywhere`; no abstract fragment reaches an ordinary one (Task 2).
4. A shape must render without throwing in both renderers, inside the canvas bounds (Task 3).
5. Alternate lines never break "a diary never repeats a line" and hidden-quirk discoveries (Task 5).

---

### Task 1: Start-date gating (`since` / `newFrom`) and the legacy pin

**Files:** Modify `js/content/index.js`, `js/generator.js`, `js/fate.js`; Create `tests/legacy.test.js` (registered in `tests.html` and `scripts/test.sh` list).

**Interfaces — Produces:** `CONTENT.newFrom: string`; `roundContent(seedKey, base) -> content` (legacy copy without `since` records, `abstractChance: 0`, `legacy: true`); fate opt `legacy` filters `since` arrivals and quiet-day lines; `dayModifier` and `modifierFor` use the gated list.

- [ ] Before any change, record SHA-like hashes (`hashString(JSON.stringify(...))`) of `generateDay` for 2026-11-01…2026-12-18, `endless:2026-12-10:0..5`, and each forced modifier on 2026-12-05.
- [ ] Write `legacy: pre-launch rounds are unchanged` asserting those hashes.
- [ ] Implement gating; run `bash scripts/test.sh legacy` → PASS, full suite → ALL PASS.

### Task 2: Abstract selection and the closed rule

**Files:** Modify `js/generator.js`, `js/content/index.js`; tests in `tests/abstract.test.js`.

**Interfaces — Produces:** `CONTENT.abstractChance = 0.1`; world tag `abstract` + one shape tag from `ABSTRACT_TAGS = ['paper','mobius','railway','skyworld','cube','shell']`; fragment flag `anywhere: true`; `generatePlanet(..., { abstract: bool })`; roll key `` `${seedKey}#${slot}#abstract` ``; never on the rare slot; kept across survivor-fix rerolls.

- [ ] Tests: abstract share 8–12% of planets over 3000 days; distinct worlds per day; closed rule both ways; `?debugAbstract=<id>` forces slot I.
- [ ] Implement; tests pass.

### Task 3: Shape renderer

**Files:** Create `js/render/shapes.js`; Modify `js/render/gl.js` (modes 7 textured-face-lit, 8 colour-face-lit), `js/render/soft.js` (z-buffered triangle path), `js/render/texture.js` (patterns `paper`, `grid`, `puffs`, `quilt`, `ripples`).

**Interfaces — Produces:** `SHAPES`; `shapeModel(visual, t) -> { tex: Tri[], flat: Tri[] }`, `Tri = { a, b, c, n, uv?: [[u,v]×3], color?: [r,g,b] 0..1, glow?: bool }`, all within radius 1.15.

- [ ] Tests (`render`): every shape returns tris within bounds, finite normals; `renderSoft` draws non-transparent pixels for each shape; GL draw does not throw.
- [ ] Implement; screenshots via `scripts/shot.sh dev.html?...` for review.

### Task 4: Abstract content pack

**Files:** Create `js/content/packs/abstract.js` (six worlds and their skies, quirks, life, twists, names), mark `anywhere` on a short list of existing fragments, add `Abstract Week` modifier, THEMES phrase `abstract worlds`.

- [ ] Balance test: each abstract world 15–85% survived; overall stays in range.
- [ ] `review.html?abstract=1` lists every abstract world on several seeds, rendered.

### Task 5: Variety on ordinary planets

**Files:** Modify `js/generator.js` (variant resolution on a `variant` fork; legacy uses the first/original), content files (alternate `log` lists, `stories`), Create `js/content/packs/oddities.js` (12 worlds, ~60 quirks, 10 skies, 10 life, 10 twists, 2 modifiers), new arrivals and quiet days in `js/fate.js`.

- [ ] Tests: alternates are all reachable; arrays respected by content-shape tests; diaries never repeat.
- [ ] Full suite ALL PASS; `docs/DEVELOPMENT.md` updated; decisions log complete.
