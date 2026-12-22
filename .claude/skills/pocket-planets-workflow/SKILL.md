---
name: pocket-planets-workflow
description: "Use when starting a new Pocket Planets feature or content batch, writing a spec, plan or decisions log in docs/superpowers/, setting up a review round for the user, working on a branch, or getting ready to commit, push or ship (pushing to main deploys the live site)."
---

# Pocket Planets workflow

## How work flows

1. **Design with the user.** Brainstorm, offer 2–3 approaches with a recommendation, and let the
   user pick. Save the result as `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`.
2. **Plan** (bigger features): `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`, with Global
   Constraints and a Review Focus list of risky cases, each with the test that covers it.
3. **Build on a branch.** Tests first where behaviour changes. `bash scripts/test.sh` must pass.
4. **Self-review**, then a **review round** with the user (below), then iterate.
5. **Update docs**: `docs/DEVELOPMENT.md` for how it works, `README.md` features for players.
6. **Ship only when asked.**

## A spec's shape

Follow the existing specs. Sections, in order:

- **Intent**: why, from the player's side, in a paragraph.
- **Goals**, **Non-goals**, **Anti-goals** (ways it could technically work and still fail).
- **Approaches**: numbered, the chosen one marked "(chosen)", with whose pick it was ("The user
  picked 2").
- **Decided / Design**: concrete fields, rules, wording, tests.
- **Left to the builder.**

Mark your own decisions inline as *(My call)* or *(builder's call)* so the user can overrule
them. Write in plain English: short sentences, colons rather than dashes, no jargon the user
didn't use.

## Building without stopping

When the user says to build and they'll review at the end, don't stop to ask. Keep a decisions
log (`docs/superpowers/specs/YYYY-MM-DD-<topic>-decisions.md`): numbered entries, each **what was
decided, and why**; sections per round ("Round two (after the user's review)"); deferred minors
listed; **questions for the user at the end**. Record their answers in the log when they come.

## Self-review before every review round

The user's time goes on taste, not on catching rules already written down. **No review round
until you have read the batch yourself and fixed what fails.**

1. `bash scripts/test.sh` passes, including `lint` (the review rules a machine can check).
2. Print the batch: `bash scripts/samples.sh "n=30&seed=<new-seed>" > .superpowers/samples.txt`
   (`has=<fragment id or prefix>` for new content, `tag=<tag>` for a theme). It shows each planet
   as the player reads it (card, then the year), lived and died alternating, with lint flags.
3. **Read every diary in full** against the table in the `writing-planet-content` skill. For
   each planet, write one line: OK, or what fails and which rule. Flags marked "known, frozen"
   are old lines: note them, don't rewrite them without asking.
4. Fix what failed, print a fresh batch with a new seed, and read again, until a batch comes back
   with nothing you would expect the user to flag.
5. Hand over the `REVIEW LINK` the report prints, with a short note: what you checked and fixed,
   and **the judgment calls you're unsure of**, so the user knows where to look.

## After a review round: feedback becomes rules

For each point the user makes:

1. Fix the planet it was about.
2. Ask whether it applies beyond that planet. If yes, **write it down where it will be enforced**:
   a check in `tests/lint.js` (with a test in `tests/lint.test.js`) when a machine can tell, or a
   row in the table in the `writing-planet-content` skill (or `pocket-planets-surveyors` for
   traits and their lines) when it takes judgment.
3. Calibrate a new lint rule on the user's own examples (they must fail it), add old offenders
   to `tests/lint-baseline.js`, and fix any new content it catches.
4. In the reply, list which notes became rules and where, so the user never has to give the same
   note twice.

## Review rounds

The user steers content by reading samples. Use the local `review.html`, **never a Claude
artifact**:

- Serve with `python -m http.server 8000`, open
  `http://localhost:8000/review.html?picks=seed~slot,seed~slot` (or `?rares=1`, `?abstract=1`).
- It shows what a player sees before picking, then the year, with voting and notes saved in
  localStorage and a **Copy all feedback** button. The user pastes feedback back into chat.
- Each new round uses **fresh seeds** (e.g. `abstract-review-2:`) so last round's notes don't
  prefill. Pick samples that show both outcomes (a year lived and a year died).
- Every point of feedback goes through "feedback becomes rules" above.

## Git and shipping

- **Every push to `main` deploys** to GitHub Pages (`.github/workflows/pages.yml` runs the tests,
  stamps the version, publishes). Never push or commit unless the user asks.
- Feature work goes on its own branch; merge to main only when asked.
- Before shipping content: set `newFrom` (and `rareFrom`) in `js/content/index.js` to the deploy
  date, confirmed with the user, and run `bash scripts/test.sh legacy`.
- Commit messages: the feature, a colon, then what changed for the player, in plain words.
  "Rare worlds: gold sparkles, badge and title, found chip, album frame, review page".
- Firestore rules changes (`firestore.rules`) must be published by hand in the console; tell the
  user when they change.

## Before you say it's done

- `bash scripts/test.sh` output, in full pass, quoted with the balance metrics if they moved.
- Screenshots read for any visual change (see the `ps1-ui-style` skill).
- Docs updated. Anything skipped or deferred said plainly.
