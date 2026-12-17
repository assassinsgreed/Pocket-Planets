# Story features on planets: design

Date: 2026-12-17
Status: built (first pass), iterating

## Intent

A planet's look should hint at the story it will tell. If a giant spider lives
there, you can see it walking. If the planet is going to split, it has a crack.
If it has cities, towers stand on its edge. Subtle hints that point at secret
content are wanted: they reward players for studying each planet before they
pick.

This follows the content direction that every fact about a planet should matter
to how its year goes. Now the picture matters too.

## Goals

- Add a small library of named **features** that content can attach to a
  fragment: `visual: { features: ['spider'] }`.
- Draw **flat** features into the surface texture: cracks, city lights, webs.
- Draw **tall** features as small blocky props that stand on the sphere and
  turn with it: a skyline of towers, a walking spider, a large walking
  creature, a flyer above the surface.
- Secret sources (the twist, and quirks hidden from the card) show a **hint**
  version before and during the year, and the **full** version on the
  result/compare screens.
- Tag the existing content where a feature fits (starter list below).

## Non-goals

- No new art style. Props are low-poly, flat-lit, snapped and dithered like
  everything else, and read at 128px.
- No physics or real 3D models. Each prop is a few boxes.
- Fragments with no `features` look exactly as they do today.

## Anti-goals

- A hint that gives away a twist at a glance. A twist hint should be a single
  hairline crack, not a planet visibly breaking apart.
- Props so big or busy that they hide the planet's colours and pattern, or
  stick out of the canvas.
- Features that contradict the text. No towers on a planet whose story never
  mentions cities.

## Approaches

1. **Paint only.** Every feature is drawn into the 64×32 surface texture.
   Cheapest, and the backup renderer gets it for free. Tall things read as
   smudges, so there's no walking spider and no skyline.
2. **Paint plus props (chosen).** A feature library where each feature uses
   whichever technique reads best: flat ones are painted, tall ones are prop
   meshes. Matches the PS1 look, and content gains one field.
3. **Full 3D.** Real models, a planet that splits into two moving halves.
   The most impressive, but a lot of work, hard to read at 128px, and it pulls
   away from the chunky style.

The user picked 2.

## Design

### Content side

- Any fragment's `visual` may carry `features: [...names]`.
- `generatePlanet` currently merges visuals with `Object.assign`, which would
  overwrite arrays. Features must be **collected** across fragments instead:
  `visual.features = [{ name, secret }]`. `secret` is true when the source is
  the twist or a quirk that is in `hiddenIds`. Check this against the final
  hidden state: a hidden quirk that ends up back on the card is not secret.
- Feature placement (where on the sphere, which way it walks) is seeded from
  `visual.seed` plus the feature name, so a planet always looks the same.

### Feature library (starter set)

| Feature | Technique | Hint version | Full version |
|---|---|---|---|
| `crack` | painted | one thin dark hairline across a hemisphere | a wide glowing fissure ringing the planet; the result screen draws the two halves slightly apart (gap along the crack) |
| `sinkhole` | painted | a small dark ring | a large dark pit |
| `lights` | painted, emissive | a few dots on the night side | dense city lights on the night side |
| `webs` | painted | — (not secret in current content) | thin bright lines between a few points |
| `towers` | prop | 2–3 short blocks | a skyline cluster of 5–8 blocks, some taller |
| `spider` | prop | — | a body plus 8 thin legs, walking slowly along a great circle; legs step in turn |
| `walker` | prop | — | a tall slow creature (giants, walking trees) on a short path |
| `flyer` | prop | — | a long body floating just above the surface (sky whales, cloud squid), on its own slow orbit |

A feature with no hint version that ends up secret is drawn as its full
version. Avoid this when tagging content.

### Rendering

- `buildTextures` takes the feature list and the screen's reveal state, and
  paints the flat features after the base pattern. The texture cache key must
  include the reveal state.
- GL: props are tiny box meshes in planet-local space, drawn with the planet's
  model matrix so they turn with it. Moving props (spider, walker, flyer)
  get an extra time-based transform along their path. They use the moon shader
  mode (flat colour, lit), with a colour taken from the planet's darkest or
  brightest palette entry, whichever contrasts more. When tall props are
  present, shrink the system scale the way rings and moons already do, so
  nothing leaves the canvas.
- Backup renderer (`soft.js`): paints the same texture, and draws each prop as
  a few pixels projected from its sphere position, only while that position
  faces the camera.
- `crack`, full version, after the year: draw the planet as two hemispheres
  offset a few pixels along the crack. The backup renderer can skip the offset
  and show only the painted fissure.
- With FX (motion) off, props are drawn at their t = 0 pose.

### Reveal state

- `mountPlanet(canvas, planet, { revealed })`. Pick screen: not revealed.
  Journey: not revealed until the verdict shows, then it switches to revealed.
  Reveal/detail/compare: revealed.

### Starter tagging

As built:

- `spider`: `lf-frost-webs` (+ `webs`), and a new `l-hill-spider`. The map
  spiders are ordinary-sized, so they get `webs` only.
- `walker`: `l-gentle-giants`, `l-stone-shepherds`, `lf-pass-giants`, `lx-shy-giants`
- `flyer`: `l-sky-whales`, `l-cloud-squid`, `q-pole-moth`
- `towers` + `lights`: a new `q-tenant-city` (no existing fragment had a real
  city: the others are mirages, buried or underwater). `to-sunken-city` → `lights`.
- `crack`: `tx-split`. `sinkhole`: `t-hollow-ground`, `q-sinkhole-samples`.

Left untagged on purpose: walking trees and tower ants (a humanoid walker or a
skyline would contradict their text), mirage and buried cities.

Props carry a light (or, on light props, dark) outline so they read against
space and on the night side.

### Tests

- Every feature named in content is implemented (same as the pattern test).
- Painted features change the texture, and hint ≠ full.
- The generator collects features from several fragments and marks secret ones
  correctly, including a hidden quirk that goes back on the card.
- Screenshot check (`scripts/shot.sh`) of a few planets per feature, with
  `dev.html` able to force a feature for review.

## Left to the builder

- Exact prop shapes, sizes, colours and walk speeds, judged by screenshot.
- How the two-halves split is drawn in GL (two clipped draws is fine).
- Further content tagging beyond the starter list.
