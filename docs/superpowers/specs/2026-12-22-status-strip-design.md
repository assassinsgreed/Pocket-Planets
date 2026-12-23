# Status strip: a shorter pick screen

## Intent

On the pick screen the stats bar and the briefing card (intro sentence, modifier, surveyor and
traits) stack up to about 235px above the solar map, so on a laptop the map, the thing you are
choosing from, starts near the bottom of the screen. Phones are less bad (the briefing already
folds to one row) but still lose a full stats panel. Everything in those panels is worth having;
it just needs to take far less room.

## Goals

- The map starts right under one slim strip, about 50px tall on desktop.
- Nothing is lost: stats, the 14 pips, the round, the modifier, the surveyor and their traits all
  stay on the pick screen. Details (trait blurbs, the modifier's text) open from the strip.
- The surveyor and their traits stay in view while reading a planet's card (traits change the year).
- Phone: the strip is at most two short rows, no sideways scrolling at 412px.

## Non-goals

- No change to the header, the diary, the reveal or Records beyond the stats bar.
- No change to what any stat means or how it is counted.

## Anti-goals

- A strip so crammed it can't be read: Press Start text stays at 10px or more, taps at 44px.
- Details that are hard to find: a tap on the surveyor, a trait or the modifier must open its text.
- Giving away a fate before the pick (the strip shows nothing the briefing didn't).

## Approaches

1. **One status strip (chosen).** Surveyor, traits, modifier tag and stats in one strip under the
   header; details open from it. The user picked 1.
2. Side panel with tabs (PLANET | SURVEYOR | STATS) beside a full-height map. Most map space, but
   picking a planet hides the surveyor behind a tab just when the traits matter.
3. HUD: stats as a header badge, surveyor as a card floating over the map. No bars at all, but a
   busier header and a card covering the map on phones.

Mockups: `.superpowers/brainstorm/ux-layout.html`.

## Design

**The strip** replaces both the stats panel and the briefing card on the pick screen. Left to
right on desktop:

- the portrait (small, still turning when motion is on), `NAME · CLASS`, and under it the endless
  line (`SURVEYOR 1 · 0 YEARS LIVED`) in endless mode;
- the trait chips, as today (`HANDY +`, `???`); a tap shows the blurb in a row that opens under
  the strip, as the chips do now;
- the modifier tag (`★ SOLAR MAXIMUM`, pink) when the round has one; a tap opens its text in the
  same row under the strip (one detail row open at a time);
- pushed right: the stats in one line (daily: `PLAYED · % · STREAK · BEST`; endless: `PLAYED ·
  SURVIVED · % · BEST RUN`) and the 14 pips.

The **Map | List toggle** moves out of the strip to sit on the map's top edge, as it sits on the
briefing card's edge today. The **planet card** panel on desktop starts level with the map, right
under the strip.

**The intro sentence goes.** Help and the welcome already explain it. *(My call.)* The round
number stays in the header's day line (`ENDLESS ROUND 1`), as today.

**Rounds without a surveyor** (days before surveyors shipped) show only the modifier tag and the
stats.

**Phone** (under 720px): two rows. Row 1: portrait, `NAME · CLASS`, a ▼ that opens the details
(traits, endless line, modifier text), as the fold does today. Row 2: the modifier tag on the
left, the stats compressed (`0 · 0% · 3`, with labels kept for screen readers) and the pips on the
right. The open/closed state is remembered as `briefOpen` is now.

**The diary and the reveal** keep a stats-only strip (the same component, no surveyor or
modifier, since their own cards show those), so the stats look the same on every screen. During
the diary it still leaves out the pick being read. *(My call.)*

**Sound:** the modifier's alert still plays once per round when the pick screen first shows it.

## Tests and checks

- UI tests for: strip present with surveyor, modifier and stats; no surveyor on old days; no
  modifier when the round has none; trait and modifier taps open one detail row at a time.
- Screenshots: desktop 1280 × 800 and 1650 × 900, phone 412 × 915 (daily, endless, with and
  without a modifier); overflow 0px; text ≥ 10px; taps ≥ 44px.
- `docs/DEVELOPMENT.md` UI section updated.

## Left to the builder

- Exact sizes and spacing in the strip, and how the stats line shortens at middling widths
  (e.g. dropping labels before wrapping).
- Whether the detail row pushes the map down or overlays it (pushing down is simpler; overlay only
  if pushing makes the map jump badly).
