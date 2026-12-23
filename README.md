# Pocket-Planets
A browser based game about picking planets to survive a year on. Inspired by HelmetSimulations (https://www.youtube.com/@helmetsimulations) and built with Claude.

Each day, you must pick from one of four planets to survive a year on. After choosing, you're told how things went. Can you build a winning streak?

## Features
- Over a billion different planet variations. Planets are generated based on an algorithm.
- 1 in 3 planets are tied to underlying interplanetary lore. Pick a lore planet and its lore is added to your Codex, whether you survive or not.
- Endless mode, for those that just want to pick planet choices without survival streaks. Everyone gets the same sequence of planets each day, so you can play it together.
- Daily modifiers on about a third of days, which shake up what turns up.
- A planet album of the last 20 worlds you've picked, with their diaries, and Codex hints for what to look for next.
- An Incident Register of every way you've died, in daily or endless.
- Rare worlds: about one planet in 200 is a hand-written world that sparkles on the map. Pick one to collect it.
- Wonders: a Rubik's-cube world whose rows turn every week, a station wreck, a garden planet, wandering magnetic poles, a giant skeleton, a moon of cheese, a living lump of flesh, a dinosaur forest, and stories that fit your surveyor's class.
- Surveyors: each day you play as one of eight classes (Botanist, Diver, Field Medic and more), each with traits that change how some dangers go, a pixel portrait and their own diary lines. In endless, one surveyor plays until they die, their hidden traits show as they matter, and the fallen go in a Crew memorial.
- A crew poll after each daily pick: see how everyone else chose (needs a connection).
- A pixel-art share card, crunchy synthesised sound, and offline play once installed as an app.
- Plays on phones (swipe between planets) and with a keyboard (1–4, Enter, Space).
- Designed with a cozy PS1 style aesthetic.

## Running locally
The site is plain static files with no build step. From the repo root:

```
python -m http.server 8000
```

Then open http://localhost:8000. Run the tests with `scripts/test.sh` (or open http://localhost:8000/tests.html).

## Releasing
Every push to `main` runs the tests and, if they pass, deploys the site to GitHub Pages:
https://assassinsgreed.github.io/Pocket-Planets/

More detail on content, tuning and testing is in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## AI Disclosure
This site was made entirely with Claude. It's just a fun time-waster app.
