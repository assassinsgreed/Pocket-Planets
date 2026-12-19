---
name: pocket-planets-invariants
description: "Use when designing or changing Pocket Planets gameplay or systems: the generator, fate and diary engine, seeds and RNG, daily or endless rounds, stats, streaks, the Codex, Incident Register, album, rare worlds, collections, sharing, the crew poll or any online feature, storage, or balance tuning. Also when a change might alter a day already played, spoil a pick, or cost money."
---

# Pocket Planets invariants

These are the rules the game is built on. Each was decided with the user. **Breaking one needs
the user's say-so first**: name the rule, say why, and ask.

| Invariant | What it means in code |
|---|---|
| **Same planets for everyone on a date** | Planets come only from the local date (`YYYY-MM-DD`) and slot, through seeded RNG (`js/rng.js`). No server, no `Math.random()` in generation. Endless rounds are seeded `endless:<date>:<round>`, so friends share them too. |
| **A day already played never changes** | New content is gated behind `CONTENT.newFrom` (`freshPack()`), rares behind `rareFrom`; `tests/legacy.test.js` pins hashes of old rounds. Move those dates to the deploy day, never earlier than today. |
| **Separate random streams** | The diary, PIP's noise, variants and cosmetics (sun, orbits, comets) each use their own stream, so wording or visuals can change without changing who survives. Add a new stream rather than drawing from an existing one. |
| **Every round has 1–3 survivable planets** | Slots reroll deterministically (`.<reroll>`) until it holds, modifier days included. |
| **Fair but not obvious** | Some fates readable from the card and picture, some true twists. Deadly twists carry a `clue`. PIP rates geology only (ignores life) with ~30% noise: picking PIP's top planet wins 52–62%, never a win button. |
| **Nothing before the pick gives the fate away** | Before the pick: no names on pick cards, no twist text, no rare title, no danger badge on a bond creature. Planets you didn't pick are revealed only after. |
| **Shares are spoiler-free** | Share text and card say how you did (a 12-month emoji row, day of death, streak, modifier), never which planet: no slot, name, art or rare status. |
| **Collections record only your own pick** | Codex unlocks from the planet you picked (lived or died); the Incident Register counts deaths you died yourself (daily or endless); rares count only if picked. Planets you saw but didn't pick add nothing. |
| **Endless never touches daily stats** | No streaks, no crew poll counts. Its own run tally, saved per day, lapses at midnight. |
| **Online features are free, forever** | No billing account, ever (Firestore on a project with none). Past quota or offline, fail with an in-world line ("Connection to Brightwell Interstellar lost.") and the game carries on. Never suggest a paid tier or a "Start free" trial. Local runs never contact the backend. |
| **Storage never stops the game** | `js/storage.js` falls back to memory; big keys trim instead of failing; corrupt data reads as empty. Album snapshots are never regenerated (content changes would rewrite history). |
| **No build, no dependencies** | Plain HTML, CSS and ES modules served as static files on GitHub Pages. Node isn't on the dev machine; tests run in headless Edge. |
| **Balance stays in range** | Survival 35–50% per planet, lore on 25–45%, no quirk over 6%, each modifier 25–60%, abstract worlds about as survivable as ordinary ones (within six points), each rare 15–85%. Fix drift with weights or tuning in `js/content/index.js`, not by loosening the test. |

## Red flags

- "It's only a wording change": diary text has its own stream, but changing which fragment is
  picked, its weight or its tags changes planets. Run `bash scripts/test.sh legacy`.
- "Today's date as `newFrom` is fine": not if players have already played today. Ask.
- Widening a balance test's limits to make it pass. Tune the content instead, or ask.
- Recording something from a planet the player didn't pick.
- Any network call that could be retried in a loop, or any service that asks for a card.

## Before you finish

`bash scripts/test.sh` passes in full (it prints the live balance metrics: quote them when
balance moved), and `docs/DEVELOPMENT.md` describes the new behaviour.
