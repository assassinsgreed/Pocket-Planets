# Solar system map on the pick screen

## Why

The pick screen is four cards. A map of the day's four planets slowly circling a
sun is more fun to look at, and opening a planet's details before choosing
turns the pick into a considered decision instead of a single tap.

## Goals

- A **Map / List** toggle on the pick screen. List is today's cards, unchanged.
  The map is the default; the toggle remembers the choice (a setting).
- Map: a sun in the middle, four orbit rings on a tilted ellipse, the planets
  moving along them very slowly. Hovering (mouse) or tapping a planet shows its
  details in a panel beside the map, without covering it.
- The panel holds what a card holds: name, PIP stars and comment, stats, facts,
  and **Live here**. In map view, picking takes two steps (choose a planet, then
  Live here). List view keeps the one tap.

## Non-goals

- No map on the diary or results screens.
- No change to generation or fate: the planets stay independent. Odd skies (two
  suns, no stars) stay odd.

## Anti-goals

- The map must not hide or slow the decision: everything a card shows is one
  tap away.
- No sideways scrolling on the 412 × 915 phone baseline; tap targets 44px or more.

## Approaches

- **Planets as page elements (chosen).** The sun and rings are CSS; each planet
  is a button holding its own canvas from `mountPlanet`, moved along its ellipse
  each frame. Hover, tap, focus, keys and screen readers work like any button.
  It reuses the renderer as-is.
- One canvas for the whole system: the most cohesive pixel look, but hand-made
  hit-testing plus a hidden accessible layer. Dropped: more code, little gain.
- Map above the cards / map replacing the cards: dropped; the user chose a toggle.

## Design

- **Orbits by temperature:** hottest planet innermost, coldest outermost, so the
  layout makes sense.
- **All four always in view** (user's requirement): the system is only gently
  tilted, the innermost ring clears the sun, so no planet ever passes behind it,
  and the planets keep a quarter-turn apart, all going round together (one lap
  about every three minutes, from a seeded starting angle), so they never cross
  or cover each other. Planets toward the back are drawn slightly smaller for
  depth. Each has its roman numeral under it. A test checks a full lap: no
  planet ever touches the sun or another planet.
- **Motion:** FX off or reduced motion freezes the planets in place (they still
  spin and draw as today's views do).
- **Desktop (over 720px):** map on the left, panel on the right. Before any
  planet is chosen the panel shows a short hint ("Select a planet to see it").
  Hover shows a planet; a click selects it and the panel stays on it.
- **Phones (720px and under):** map full width; the panel is a sheet that comes
  up from the bottom when a planet is tapped, with a close control. Each planet
  carries its numeral on the map, so the list's I–IV tabs aren't needed there.
- **Keys:** `1`–`4` and the arrows select a planet and focus the panel's Live
  here, as they do with cards today.
- The chosen planet is ringed on the map.

## Left to the builder

Exact sizes and colours of the sun and rings (crisp pixel look, matching the
palette), the sheet's animation, and the hint's wording. Tests in
`tests/ui.test.js` for the toggle setting, orbit order and pick-through-panel;
a `phone.html` check for overflow.
