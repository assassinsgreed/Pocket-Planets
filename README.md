# Pocket-Planets
A browser based game about picking planets to survive a year on. Inspired by HelmetSimulations (https://www.youtube.com/@helmetsimulations) and built with Claude.

Each day, you must pick from one of four planets to survive a year on. After choosing, you're told how things went. Can you build a winning streak?

## Features
- Over a billion different planet variations. Planets are generated based on an algorithm.
- 1 in 3 planets are tied to underlying interplanetary lore. When choosing these planets, their lore is added to the Codex.
- Endless mode, for those that just want to pick planet choices without survival streaks.
- Designed with a cozy PS1 style aesthetic.

## Running locally
The site is plain static files with no build step. From the repo root:

```
python -m http.server 8000
```

Then open http://localhost:8000. Run the tests with `scripts/test.sh` (or open http://localhost:8000/tests.html).

## Releasing
Pushing a tag that starts with `v` runs the tests and deploys the site to GitHub Pages:

```
git tag v1.0.0
git push origin v1.0.0
```

## AI Disclosure
This site was made entirely with Claude. It's just a fun time-waster app.
