# Abstract worlds: decisions and open questions

A running log of every choice made while building
[the design](2026-12-18-abstract-worlds-design.md) without stopping, for the user's final
review. Each entry: what was decided, and why. Questions for the user are at the end.

## From the builder check

1. **One release, not three.** Built in stages but released together after review, on one
   start date (`newFrom`). Why: the user reviews at the end, and any fix after a deploy
   would change days already played.
2. **Abstract worlds go live only once all six are written.** Why: with only paper, two
   abstract slots in a day would be the same world.
3. **Fallback:** if a slot rolls abstract and every abstract world is already used that round,
   it draws an ordinary world. Why: never break "four different worlds a day".
4. **Work is on the `abstract-worlds` branch, uncommitted and unpushed.** Why: pushing to main
   deploys, and commits are left for the user to ask for.

## While building

5. **`newFrom` is `'2026-12-21'`, a placeholder.** Rounds before it are frozen exactly as
   they were (pinned by `tests/legacy.test.js`). Move it to the real release day; it must
   be after today's date, or rounds already played would change.
6. **Fresh content is gated as a whole:** every record in the abstract and oddities packs,
   every new modifier, arrival and quiet-day line is stamped `fresh`, and old rounds see
   only `log[0]` and the original `story`.
7. **The closed rule has an `anywhere` opt-in.** Abstract planets take only their own
   fragments plus ones marked `anywhere`. Marked: twists t-sun-sneeze, t-pip-wrong,
   t-other-you, t-morning-gifts, t-nothing-happens, t-borrowed-day, t-old-message,
   t-wrong-letter, t-rerun, t-plant-sitter; quirk q-other-colonist. Not marked
   (considered, then left out because they made abstract worlds too safe): t-double-booked,
   t-pip-right, t-slow-time.
8. **Abstract fragments require `'abstract'` too**, not only their shape tag, because the rare
   world r-stacks-world is tagged `paper` and was picking up paper-world quirks.
9. **Arrivals and quiet days are only partly closed.** `skyworld` joins `ocean` and `gas` as
   "no dry land" for generic lines, and arrivals gained `requiresAny` (unused so far). A few
   generic lines ("a rock that looks like your aunt", "name the nearest hill") can still
   land on a paper or cube world: the review counted 4 generic lines in 1,092 abstract
   diaries. Deferred, see below.
10. **Abstract dangers are weighted ×1.8** (`DANGER_WEIGHT` in `packs/abstract.js`). Before,
    the abstract worlds survived 58–72% of the time, against ~44% for ordinary ones; now
    43–59%. The sky world and the Möbius strip are still the easiest (~59%).
11. **Balance moved a little toward easier.** Main: survival 43.0%, PIP top pick 58.6%,
    lore 37.2%. Branch: 45.3%, 59.9%, 32.6% (all within the tests' limits). Lore is
    lower because there is more lore-free content in the pool.
12. **Abstract Week** gives abstract worlds a 33% chance per slot (otherwise 10%). Two more
    modifiers: Cosy Week and Long Nights.
13. **Shapes, my calls on the looks:** the Möbius strip is tipped ~60° and the railway ~55°
    so they aren't seen edge-on; the giants are a pale violet (#8a7aa8) so they show
    against black space and bank as they turn; a lamp rides the Möbius strip and a train
    rides the railway. Shapes are drawn at 92% of the planet size.
14. **Renames to avoid duplicate ids:** the cube quirks are `qk-*` (`qc-edges` existed), the
    new bubble sky is `s-soap-bubbles`.
15. **Abstract deaths enter the register and the album automatically**, like any other
    fragment, with no special handling.
16. **Variety for ordinary worlds:** every one of the 54 worlds has two alternate quiet-day
    lines; 38 have a second story. Common quirks did *not* get alternates (the spec said
    "alternates for common quirks"): left for a later pass.
17. **Test limits changed:** modifier count 10–18 (was a tighter range, now 16 modifiers);
    frontier "touched" share at least 15% (was 20%: more worlds dilute it); variant
    reachability checks a share of lines seen rather than every line.
18. **review.html fixes:** clue rows were labelled "undefined", now "Sign".
    `review.html?abstract=1` shows each abstract world twice, once lived and once died.
19. **Nothing is committed.** All work is uncommitted on branch `abstract-worlds`.

## From the final review

A fresh reviewer read the whole branch and independently checked that every old round
(596 of them, rare and modifier days included) generates byte for byte as before, and
that 2,800 new rounds hold the closed rule both ways with no repeated worlds or lines.

Fixed (each with a test that failed first; suite 255/255):

20. **Abstract Week could show no abstract worlds** (18% of its rounds) despite promising
    a third. It now guarantees at least one (`abstractMin: 1`, a seeded non-rare slot).
21. **Two "worse" lines blamed facts that weren't on the planet:** the railway's whistles
    and the cube's echoes keyed on `noisy`, which the hum sky also gives. They now key on
    their own `whistles` / `echoes` tags.
22. **Oddities that clashed with ordinary worlds:** the lighthouse "far from any sea" on
    oceans; the surprise party "behind the rocks" and the good neighbour "over the hill" on
    gas and ocean worlds; "the sun stops" on the tidally locked world; "the leaves turn" on
    glaciers and lava (now needs plants); heavy hats made your gear "brittle" (tag dropped).

Ruled, not fixed:

23. **`newFrom` stays a placeholder** (2026-12-21). It must be set to the deploy date when
    this is merged, or rounds dated between 12-21 and the deploy would change for players
    who already played them. A test can't know the deploy date.

Deferred minors (for a later pass):

- Generic rock/hill lines can still land on abstract worlds (rare, see 9).
- `?debugAbstract=` does nothing on dates before `newFrom`, including today (add `&date=`).
- The GL shape path rebuilds its triangle buffers every frame (small, but garbage on phones).
- A few hidden-quirk lines don't read as discoveries (qr-wobble, qm-orchard, qo-chair-rocking).
- A few diary lines repeat their card text nearly word for word (lh-moths, qh-real-stars,
  qs-hollow, qo-velvet-hollow, qo-chair-shelter, sa-fizz).
- Bathwater's worse line blames the water for drowsiness that might be the lavender sky's.
- Nicknames can borrow from a quirk's tag (a paper world nicknamed from the candle list).
- Codex hints may mention "worlds that are not round" between deploy and `newFrom`.
- Abstract planets overall survive ~50% against ~45% overall (shell 41%, sky world 60%).
- The balance test skips hazards that have only `stories` (none exist).

## Round two (after the user's review of the abstract worlds)

Answers given: ship later today; abstract worlds should survive about as often as ordinary
ones; overall survival may come back down; no alternate quirk lines for now; add a ring
world, a space whale and a built planet (original, no borrowed lore).

24. **`newFrom` is now 2026-12-19**, the day after shipping. Today's rounds (12-18) are
    already being played, so they stay as they were.
25. **Three new abstract worlds**, nine in all: a ring world round a small sun (built by the
    Former Tenants, with keeper machines and a sweeper), a space whale with a meadow on its
    back (Driftfolk riders, lice, dives), and a built planet of panels and seams (a Brightwell
    model, a caretaker job, a planet about to be switched on). Each has three skies, nine
    quirks, three life, three twists, two stories and three looks. The artificial planet
    has no dish or trench; it has glowing seams, lit windows, aerials and a crown of blocks.
26. **Diaries, from newFrom on (all worlds, not only abstract ones):** the killer's warnings
    come in its last 30–60 days; a survived build-up shows its escape; a fatal year tells one
    other danger at most; a saving twist always gets its line; reveals (`late`, set on
    t-rerun) come after mid-year; stories finish before the closing danger; quiet days go in
    the longest gap, and gaps over ten weeks get filled; up to 11 entries (was 9). Older
    rounds are unchanged (the legacy hashes still pass).
27. **`hurt` lines:** every abstract danger says how an old injury makes it worse ("You are
    weaker than you were after last time, and..."), between its warnings, when the diary
    showed an aftermath earlier. Ordinary dangers have none yet.
28. **Möbius:** the lapping storm became an old engine that runs round the strip faster every
    lap. The sliding-dome warnings now say plainly that the dome slid.
29. **Railway moons have no air:** their skies are now black space, the other moons, and a
    striped planet; the "any abstract world" skies skip the railway; the express shakes the
    rails instead of blowing wind; the whistles come over the radio.
30. **The humming sky (sa-hum) is gone.** The sky world says its clouds are firm as packed
    snow, and its main story is now about a giant.
31. **The shell's story has stakes** (the little sun going out, something howling in the dark).
32. **Looks:** paper is crumpled harder with folded ridges; the Möbius strip is wider with a
    bright edge, so the twist shows; the sky world has four separate clouds and bigger
    giants; the cube has your dome, a few blocks, birds when its birds are on the card, and
    glowing tiles when the heat-tiles danger is; the shell is shaded inside, has a rim, and
    rocks instead of spinning, so its open side stays toward you (thumbnails included); the
    ring and whale rock too. Every abstract world has three looks (a dark grey shell among
    them). WebGL now uses the same pose as the thumbnail renderer.
33. **Names:** abstract planets are nicknamed only from their shape ("Old Candle" can't
    happen on paper any more); "Plumb" became "Facet".
34. **Balance:** abstract dangers weigh 3 (shell 2, railway 2.3, cube 3.6, sky world 4).
    Abstract 44% against ordinary 44%; each world 41–50%. Overall survival 44.7%, PIP top
    pick 59.5%.
35. **review.html** uses new seeds (`abstract-review-2:`), so round two shows new planets and
    your round-one notes don't prefill them.

36. **The whale, redrawn after a first look ("hard to tell what it is"):** smaller (about
    three-quarters of the frame's length), with a big blunt head, a slim tail that sweeps up
    to flukes raised in a V, a long flipper, a pale belly and a spout from the blowhole. It
    is rolled a little toward you so its back and meadow show, and rocks less. The dark-teal
    look is brighter. The render test's minimum size for the whale is 200 pixels (300 for the
    others), since it is now small on purpose.

37. **The breathing planet (Bellows, Lung, Sigh), from your idea:** a lumpy ball that
    swells and shrinks between 75% and 100% of its size. One breath takes about 13 seconds,
    with a short pause at the top and at the bottom (`breath(t)` in `js/render/shapes.js`).
    Its birds stay the same size. Its stories are told by the breath: the tide of air that
    comes and goes, the warm side, the thin top. Its dangers are the squeeze (valleys close
    on the out-breath), the sneeze, the fever and the ticks. The pickers are its allies. Its
    twists: the last breath (dooms), the planet growing fond of you (saves), and dreaming.
    It has three looks: green meadow, pink flesh and grey stone. It survives about 45% of
    the time. A render test checks that its smallest size is about three-quarters of its
    largest.
38. **Escapes only use what you always have.** An escape or survive line can show in a year
    when the helpful quirk never turned up (for example a ridge, a cave or a burrow). So
    those lines now lean only on the dome, ropes and your own body: high ground, lying flat,
    sealing the dome. This was done across several abstract worlds.

## Round three (after the second review)

39. **Abstract worlds are always named for their shape** ("Crease Landing", "Old Junction",
    "Cirrus Drift"), never with an alien name like Trorvoth: the alien names read as ordinary
    worlds. Each shape now has five to eight words. A name never repeats a word ("Hollow
    Hollow"). Ordinary worlds still get a nickname three times in ten.
40. **Paper looks like sheets of paper:** loose sheets bent round a smaller crumpled ball,
    each stacked a little above the last, in slightly different shades, with one corner
    turned up. About half are ruled. The crumpled ball shows in the gaps.
41. **The sky world is a ball of open sky** (dark below, pale at the top, in each look's own
    colours) with eight small flat-bottomed clouds half in and half out of it, one carrying
    your dome. The giants are smaller and fly outside it. The four big clouds are gone.

## Round four (the whale reworked, a flat world added)

The user's ask: the space whale felt too like the sky world's flying giants; rework it into
something similar, and add a flat world with stories about its edge.

42. **The whale became a space beetle** (`w-beetle`, tag `beetle`): the same idea, a living
    world that carries you between stars, but an insect pushing a small sun ahead of it,
    with a meadow on one wing case. Nothing flies or swims, so it does not echo the sky world.
    Its dangers: the wing cases opening to fly (the meadow tips up like a drawbridge), the sun
    swinging over its back when it turns, and a rival beetle after its sun. Its doom twist:
    the beetle buries its sun in the dark. Its saving twist: you built on its favourite spot.
    The Driftfolk link moved from the whale's harness rings to old ropes on its bristles.
    Looks: teal, violet-green and bronze shells, each with its own sheen.
43. **A flat world** (`w-flat`, tag `flat`): a disc of land with an edge, drawn tipped toward
    you, a layered cake of rock at the rim, rivers pouring off it and a small sun that goes
    over by day and under by night. Dangers: the edge crumbling toward you, the world tipping
    like a plate, and the underfolk who climb up over the edge at night to get out of their
    own daylight (lanterns keep them off). Twists: another flat world coming down like a lid
    (dooms), a net under the edge (saves), and a visitors' book at the centre. Stories: walking
    to the edge, and the sun getting stuck underneath.
44. **Eleven abstract worlds now.** Both are `fresh`, so like the rest they start on
    `newFrom` (2026-12-19). Survival over 400 seeds: beetle 54%, flat 51% (the others run
    41–50%). The sun swing started as lethal and took half of all beetle deaths; it is harsh
    now, and the never-setting sun makes it deadly (an aggravation).
45. **Stories were rewritten so they hold up when spread over months.** The diary places a
    story's three lines far apart, so "it is still standing there" or "a week out" read
    wrong. The new lines say "every week" or "now" instead.

### Answers (round four)

The user: ship every abstract world today, even if it changes rounds already played; the
beetle reads fine; the cube should have no falling-off-the-edge outcomes; bring the beetle
and the flat world down a little.

46. **`newFrom` is now 2026-12-18 (today).** Today's rounds change for anyone who already
    played them, as the user accepted. The legacy pin now covers rounds up to 2026-12-17; its
    new hash was checked against the last commit's code, so earlier days are untouched.
47. **The cube has no falls off an edge.** The edges danger became a flood that pours over
    the edge from the face next door (`qk-spill`: handrails and ropes still help). The
    square-winged birds no longer herd you over the edge; they steal the dome's square
    panels (`lc-magpies`: hatches still help). The cube survives 47% of the time.
48. **Beetle and flat-world dangers weigh 3.5** (was 3): beetle 50%, flat world 50%. The other
    abstract worlds run 42–51%.

## Questions for you (round two)

- Do the ring, whale, built and breathing planets look and read right? (review.html?abstract=1)
- Diaries now run up to 11 entries. Too long?
- Ordinary dangers could get `hurt` lines too, so an earlier injury matters on every world.
  Worth doing?

## Questions for you (round one, answered)

- When will this ship? `newFrom` should be that day (currently 2026-12-21).
- Are the sky world (~59%) and Möbius strip (~58%) too gentle, or is a softer abstract
  world fine as a treat?
- Survival rose from 43% to ~46% overall. Accept, or tune back down?
- Should common quirks get alternate lines too?
- Do the shapes read well, and do any of the abstract stories feel off? (The review page.)
