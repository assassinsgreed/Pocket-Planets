---
name: ps1-ui-style
description: "Use when changing anything the Pocket Planets player sees: CSS, HTML, screens and dialogs in js/ui/, buttons, labels and wording, the share card, the planet renderers in js/render/, sound, or the phone layout. Also when a change looks wrong on a phone, scrolls sideways, or doesn't match the chunky late-90s console look."
---

# PS1 UI style

## Core principle

The whole game looks and sounds like a cozy, fuzzy late-90s console menu: chunky bevelled panels,
pixel fonts, a low-res dithered planet, crunchy synth sound. **Readability beats fuzz**: if an
effect makes the diary or reveal hard to read, the effect is turned down. And it must work on a
412 × 915 phone with no sideways scrolling.

## Look

- **Colours: only the `:root` variables** in `css/style.css`: `--bg`, `--panel`, `--panel-2`,
  `--hi`/`--lo` (bevel light and shadow), `--text`, `--dim`, `--gold` (selected, pressed, new),
  `--good`, `--bad`, `--pip` (PIP and links). Modifiers use their own pink (`#ff8ad8`).
- **Panels and buttons are bevelled**: `border: 3px solid; border-color: var(--hi) var(--lo)
  var(--lo) var(--hi)`, a hard black outline and a hard offset shadow. Pressed buttons invert the
  bevel. No rounded corners, soft gradients, soft shadows or blur on panels and buttons (the
  header's gradient is hard colour stops: a bevel line, not a fade).
- **Fonts**: `PressStart` for headings, labels and buttons (uppercase, **10px minimum**); `VT323`
  for body text. Whole-pixel sizes, no font smoothing.
- **A selected state is gold**: segmented toggles (`Daily | Endless`, `Map | List`) show the
  pressed side gold with `aria-pressed`. `button.gold` is the main action.
- **Icons are pixel art** (12×12, like the FX and sound icons) or characters in the pixel font.
  Arrows are `\u25B6\uFE0E` / `\u25C0\uFE0E` (the `FE0E` stops iOS drawing an emoji). ★ marks
  PIP, modifiers and anything new; a pixel flag (`px-flag`) marks your pick.
- **Canvases are pixelated**: `image-rendering: pixelated`, drawn small and scaled up.
- **The CRT fuzz** (scanlines, grain, colour fringe) lives under `body.fx` only.

## Motion and sound

- Everything that moves or sounds is off when **FX is off** (`body:not(.fx)`) and under
  `prefers-reduced-motion`. Add both rules for any new animation.
- Sound is synthesised (Web Audio, 11 kHz, 4-bit crush, short), never audio files. It plays only
  with FX on, sound not muted, and after the first user gesture (`js/audio.js`).

## Planet rendering (`js/render/`)

- WebGL1, no library, into a ~128px target, scaled with nearest-neighbour. Low-poly mesh,
  **vertex snapping** (the wobble), affine texture warp, a ~64×32 texture, Bayer dithering to
  reduced colour, flat lighting with a hard terminator, additive glow shell instead of bloom.
- Props and shapes are a few low-poly boxes or triangles, flat-lit, snapped and dithered like the
  planet. They must read at 128px and not cover the planet's colours.
- The software renderer (`soft.js`) must draw the same planet: any new look needs both paths.
  One shared GL context draws every planet (`views.js`); thumbnails use the software renderer.
- Cosmetic randomness (sun, orbits, comets, ships) uses its own seeded stream and never touches
  the planet or fate streams.

## Layout and phones

- Baseline: Pixel 10 Pro, **412 × 915 CSS px, no horizontal overflow anywhere**. Tap targets
  **44px** minimum. Breakpoint at 720px (list becomes a carousel, side columns stack).
- Check it with `phone.html`, which frames the game at 412 × 915 and reports overflow:
  `bash scripts/shot.sh "phone.html?debugPick=1&click=..." .superpowers/shots/phone.png 560,940`,
  then Read the PNG.
  Check desktop too: `bash scripts/shot.sh "index.html?debugPick=1" out.png` (1280 × 900 by
  default). The output path is relative to the repo root; use `.superpowers/shots/` (ignored by
  git).
- Debug switches (`?debugPick=`, `?debugAlbum=1`, `?date=`, ...) are listed in
  `docs/DEVELOPMENT.md`. They only work on localhost; new ones must too.

## Code conventions

- Build DOM with `h(tag, attrs, ...children)` from `js/ui/dom.js`. **Text goes in as text
  nodes, never `innerHTML`.**
- **One look for a planet** everywhere: `planetDetail`, `pipBlock`, `facts` in `js/ui/detail.js`.
  Reuse them instead of drawing a planet's details again.
- Dialogs get `closeX(modal)` (a sticky ✕). Paged dialogs keep every page the same height so
  Prev / Next don't move.
- Storage goes through `js/storage.js`, whose errors never stop the game.
- Keyboard: `1`–`4` choose, Space/Enter read the diary on, Esc closes. Rules live in
  `js/ui/keys.js`.

## Wording

- Labels are short and uppercase in the pixel font: YOU SURVIVED / YOU DIED, IF YOU HAD PICKED
  THIS: YOU WOULD SURVIVE / DIE, KILLED YOU, SAVED YOU, MADE IT WORSE, FOUND, SIGN.
- Before the pick, nothing gives away a fate: no names, twist text or rare titles. Shares never
  identify today's planets (see the `pocket-planets-invariants` skill).
- In-world messages over error messages: a failed poll says "Connection to Brightwell
  Interstellar lost."

## Before you finish

1. `bash scripts/test.sh ui` (and the full suite) passes.
2. Screenshot the change at the phone baseline and on desktop, then look at both PNGs: overflow,
   10px text, 44px taps, the bevel look.
3. Update the UI section of `docs/DEVELOPMENT.md` if behaviour or layout changed.
