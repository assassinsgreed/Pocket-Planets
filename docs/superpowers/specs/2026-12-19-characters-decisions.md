# Surveyors: decisions log

Built from `2026-12-19-characters-design.md` and the plan `../plans/2026-12-19-characters.md`.
Each entry is what was decided, and why. Questions for you are at the end.

## Round one (the build)

### Content

1. **Danger kinds live in their own file** (`js/content/kinds.js`), merged onto fragments as
   `kind`. Why: 215 dangers to label, and keeping the labels apart from the text means a
   relabel can't touch a planet.
2. **Pools of 10 traits per class**, not the plan's 4. Why: the spec asks for "large (10+)".
   Each pool is 4 guards, 4 exposes and 2 luck traits.
3. **Traits are broader than the draft** (2 to 7 kinds each). Why: with narrow traits a trait
   changed only 0.3 to 3% of outcomes, under the spec's 3 to 15%. Now 3.1 to 6.0%.
4. **Some draft traits were renamed or reshaped** so a class's fixed trait never meets one of
   its own pool's exposes: Crystal Cutter is now Night Blind, Pressure Seals is Cheap Seals,
   Radiologist is Thin-Skinned, Loud Worker is Clumsy. Squeamish exposes organic and buried
   things (not beasts, which First Aid guards); Hasty for Science exposes machines and old
   tenants (not alien life, which Trained Eye guards).
5. **Clashes are by kind:** two traits clash when one guards a kind the other exposes, and a
   surveyor never holds both. On a danger with kinds on both sides, the expose wins. Why: the
   "same danger" rule blocked almost every broad trait, since most dangers have two or more kinds.
6. **No seismic content pack.** Rock Sense reaches its home-worlds target with the quakes,
   rockfalls and terrain dangers already there.

### How traits work

7. **The chances:** a guarded danger kills 8% of the time, an exposed one 60%; careful traits
   ×0.45, reckless ×1.8, all kept between 5% and 60%. Why: at ×0.5 and ×1.6 the luck traits
   changed only 2.8% of outcomes, under the 3% floor.
8. **"Home worlds +10 points" is measured against the other classes on the same planets.** Home
   worlds carry their danger, so they're deadlier than average for everyone; against a class's
   own average the lift came out negative. Against other classes it is +12 to +19.
9. **An exposed danger counts towards "two harsh dangers kill"** even when it's countered, so an
   expose can never turn a certain death into a roll.
10. **The planet card never depends on who plays.** Hidden facts, PIP and the look come from the
    year without a surveyor; only the year is re-run.
11. **The round check** (no survivor or four) flips the one closest roll, using no new
    randomness. It fires on 3.5 to 4.3% of rounds per class.
12. **`charactersFrom` is 2026-12-23** for now: tomorrow, never today, since today may already be
    played. It must move to the deploy day before shipping.

### Diary

13. **A trait's "saved" or "got" line is told whenever a trait decided the year.** In a full diary
    it takes a generic line's place, or failing that the latest plain quiet day (never day 1).
    Self-review found it was being dropped in 96 of 100 saves before this.
14. **A save is told just before how you got through it** ("You have read about this..." then the
    danger's own close line). A death's line comes after the killer's last warning.
15. **A trait line can be kept for some kinds**, so Strong Swimmer's "The water takes you" is only
    told on water dangers, its cold line only on cold ones, First Aid's fever line only on disease,
    and Dig Too Deep's digging line only underground.
16. **Lines rewritten after reading the samples:** Claustrophobic, Sun Lover and Thin-Skinned's
    "got" lines named one danger when the trait covers several. Magnetic storms are now labelled
    tech (their story is a sulking suit computer), laughing gas is air and toxic (not mind), and
    Blast Happy no longer exposes tech.

### Screens

17. **Trait chips carry + or -** (helps or hurts), green or red. Tap one for its line; tap again to
    hide it. Unlearned endless traits read `???`.
18. **The why panel says "Your {Trait} trait..."**: "saw off the local life", "made it worse",
    "tipped the odds against you". "Trait" is there because many names are adjectives ("Your
    Clumsy made it worse" doesn't read).
19. **Trait chips go on the danger they touched:** "GREEN THUMB SAW IT OFF", "HAY FEVER MADE IT
    WORSE". On endless planets you didn't pick, an unlearned trait shows as "A TRAIT", so nothing is
    learned off-pick.
20. **Where things sit:** the strip is inside the briefing card (map and list views); the Surveyor
    block is in your own planet's detail (reveal and Records); the endless handover sits above Next
    planets; the Crew tab is the fourth Records tab (tabs shrink on phones so they fit one row).
21. **The Incident Register says "as the {Class}"** on deaths that had a surveyor.
22. **Portraits are up to 320 triangles**, not the plan's 120 to 200. At 40 × 44 pixels they read
    low-poly anyway, and they cost almost nothing.

### Process

23. **Nothing committed.** The work is on branch `characters`, uncommitted, as the workflow says
    (commit only when asked). Your two UI commits on the branch are untouched.

## Deferred

- (Fixed in round two, see 35.) The test "album: tabs switch between planets and incidents" (it expected
  `PLANETS · 0`; the Records heading now reads `PLANETS PLAYED · 0`). Left alone: it predates this
  work.
- Two of Old Hand's and Company Badge's saved lines are general; if a kind-specific one reads
  better, the `{ kinds, text }` form is ready for it.

## Questions for you

1. **Launch date:** is `charactersFrom` the deploy day you want? It is 2026-12-23 now.
2. **Broader traits and renames** (3 and 4): happy with the new names and wider reach?
3. **Chances** (7): luck traits at ×0.45 and ×1.8 instead of halving and "more than half"?
4. **Home worlds** (8): did you mean "better than other classes there" (what's built) or "better
   than the class's own average" (not reachable with traits that only touch harsh dangers)?
5. **Why panel wording** (18): "Your Green Thumb trait saw off the local life." OK, or would you
   rather drop "trait" and accept odd reads for adjective names?
6. **Mobile:** the strip adds about 120 px to the phone pick screen (more with a trait's line
   open). Keep it in the briefing card, or fold it behind a tap?

### Your answers (round one)

1. Surveyors start on 25 December. 2. Mostly fine, but traits should come from the job; luck
traits rarely felt like a match. 3. The numbers felt a bit low and a bit high; we'll see.
4. A class on its own sort of world should do slightly better, so it feels like an informed
choice, not an easy win button. 5. No: "trait" in the why line feels awkward. 6. Maybe an
expandable card; phone space is tight, ideally one design that holds person, planet and modifier.

## Round two (after your review)

### Dates and old lines

24. **`charactersFrom` is 2026-12-25.** New fixes to old lines start the same day
    (`rewriteFrom`).
25. **Old lines are fixed with rewrites, from 25 December on** (`REWRITES` in
    `js/content/rewrites.js`). Days already played keep the original, as always. Fixed: Susken's
    twist no longer promises the year goes perfectly ("Everything here tastes of pennies.
    Everything."); "Nothing strange happens" reads as unsettling rather than safe; the sky advert's
    first sight no longer says "again"; beans "go bad", not "off" (Erre); the spoiling hour gets
    a third warning (Port Atoll: "explored more"); the waterspout "wanders back out to sea" (Old
    Shoal).

### Traits come from the job

26. **Luck traits renamed after the job**, with lines about the warnings the diary has just
    shown: Lost in a Leaf, Greenhouse Habits (botanist); Untested Theory (scientist); Behind on
    Quota (planetcracker); Turns Back Early (explorer); Safety Seminar, First Time Off-World (rep);
    Late-Night Fixes (engineer); Triage (medic); Buddy Checks, Depth Chaser (diver). Hard Hat,
    Meticulous Notes, Steady Hands, Thrill Seeker and Overworked kept their names, with job-shaped
    blurbs. A luck line is told only when the diary has shown a warning.
27. **Weak names renamed too:** Sun Lover is Greenhouse Grown, Thin-Skinned is Never Off the
    Ward, Sleepwalker is On Call (answers every alarm half asleep). Ids stay the same (none have
    shipped), so nothing else moves. *(My call.)*
28. **Every saved and got line was rewritten** for a particular kind of danger and names the
    thing: no "You poke it with a probe", no "miles away when it happens", no "Watch this". The
    line told is the one for the danger's main kind (toothed flowers are plants before they are
    biters). Checked by machine: every guard or expose line is tagged, the tags cover every kind
    the trait names, no bare "it", luck lines mention the warnings.
29. **Class knowledge** (Rust Watch's Rep and the blue jar): a class can tell a danger its own
    way, in the diary only. Ten so far, at least one per class: the Rep knows Blue Comfort, the
    recalled SunnyDome and the auditor's Appendix Q; the medic knows soft bones; the diver counts
    wave sets; the botanist knows the white mould; the planetcracker knows moving ice; the
    scientist hears resonance; the explorer knows mirages; the engineer greases against rust.

### Why line and balance

30. **The why line drops "trait"** and names the danger by kind: "Green Thumb saw you through
    the spores.", "Hay Fever made the pollen worse.", "Lost in a Leaf pushed your luck too far.",
    "Greenhouse Habits kept bad luck at bay." An unlearned endless trait is "Something about you".
31. **Home worlds: slightly better, never a win button.** Guarded dangers are now a 15% risk
    (was 8%), careful traits ×0.4. Home worlds are hard worlds, so the test is two-sided: a class
    lives there at least 8 points more often than other classes would, and at most 8 points more
    than it does anywhere. Now: 40–52% at home against 47–49% overall, and 26–36% for other
    classes on those worlds. Heavy Lifter also guards rockfalls and Iron Stomach poison, to keep
    every trait mattering on at least 3% of planets. *(My call; say if home should feel stronger.)*

### Screens

32. **The phone briefing folds to one row:** portrait, NAME · CLASS, the modifier's ★ title and
    a chevron. A tap opens the intro, the modifier text and the traits; the choice is remembered.
    Desktop always shows it open. A bigger single design for person, planet and modifier together
    is a question below.
33. **Records tabs back to 10px** (round one had shrunk them to 9px, under the style minimum).
    They still fit one row on a phone.

### Rules written down

34. Machine checks: `tests/surveyor.test.js` (line rules above, calibrated on your four
    examples); `tests/lint.js` rule `gone-off` (the two frozen originals baselined). Judgment
    rules added to the writing-planet-content skill: harmless twists promise nothing, a first
    sight is a first sight, plain words, phrasing that fits the thing, killers get room to build,
    surveyor lines, class knowledge, rewrites.
35. **The album test you hit** ("PLANETS · 0") now expects "PLANETS PLAYED · 0", matching your
    records commit.

## Deferred (round two)

- **Hiola's parcel twist** came out of nowhere: it needs a set-up line earlier in the year.
  That changes which lines a planet tells, so I left it for you to rule on.
- **Trevy**: many warnings and then you lived. That is the "lucky" roll working as designed;
  say if lived years should cap their warnings.
- **Troraen's warship**: the guns' story doesn't track across the year (a turret that "loses
  interest"). A content pass on the warship's lines, not surveyor work.

## Questions for you (round two)

1. **Home worlds:** 40–52% at home against 47–49% anywhere. Feels right, or nudge it up?
2. **Renames:** happy with the job-shaped names (Lost in a Leaf, Behind on Quota, Late-Night
   Fixes, Depth Chaser...)?
3. **One phone card for everything:** the fold is in. Want a mock-up of a single card that holds
   the surveyor, the chosen planet and the modifier together, or is the fold enough?
4. **Deferred content** above: fix Hiola's parcel, Trevy's warnings and the warship now, or in a
   later content round?

### Your answers (round two)

1. Home worlds: you didn't follow the question (explained in plain words in round three's reply).
2. Renames: mostly, but trait descriptions read like diary entries instead of personal habits.
3. Phone card: you'll judge it on localhost:8080 once it is on main.
4. Deferred content: fix it now.

## Round three (after your review)

36. **Descriptions are habits.** Every trait's blurb now starts with what you do ("You follow
    your curiosity without thinking. You get lost, fall off things and meet animals."), then
    what it changes. The job-shaped names you flagged were renamed to match: Absorbed in
    Plants, Note-Taker, Trusts the Badge, Hands-On Theorist, Safety First, Quota-Driven, Knows
    the Company, By the Book, Packs the Good Kit, Smooth Talker, Buys the Best Suit, Panics
    Off-Script, Never Clocks Off, Touches Everything, Buys Cheap, First Aider, Burns Unit
    Veteran, Hospital Pale, Always On Call, Checks Twice. Ids are unchanged. A test checks the
    "You ..." shape, calibrated on Indoor Type, On Call and Wanders Off.
37. **Lines name the thing.** "What is the creature?" (Port Spray): a trait line can say
    `{thing}`, filled from the danger's own noun ("the hermit crabs"), 88 dangers named.
    Lines that only fit water, or only fit sea creatures, were split so each fits.
38. **Land/sea/land** (Port Corner): the sea-legs line no longer mixes ground and deck.
39. **"After last time"** (Exhale Rest): 31 hurt lines reworded ("Your old hurt has left you
    stiff..."); lint rule `last-time` stops new ones.
40. **Incohesive years** (Exhale Rest, Trevy): a lived year tells two danger threads at most,
    trait-guarded ones first; a trait's saved line is told only if its danger was.
41. **Out of place** (Old Frost tortoise) and **day 58 mentions day 200** (Xisda): fixed with
    `FIXES`, from Dec 25. These change those planets from that date, which is fine as nothing
    after Dec 25 has been played.
42. **Hiola's parcel** now has a postbox set-up; **Troraen's warship** builds over three warnings
    (turrets swing round together, then track you), with an escape that follows on.
43. **Old Frost's slow death:** the day you die is the danger's own window; traits change
    whether you die, not when. Kept.
44. **Port Tableland, Neshex:** surveyor didn't tie in. Accepted, as you said.
45. **Smaller:** the burning ice counts as heat only; careful traits ×0.35 (to keep flips at 3%+).
46. **New skill:** `pocket-planets-surveyors` covers traits, lines, kinds and nouns, class
    knowledge, balance, the portrait and the screens.
47. **Live from today.** You asked for surveyors to start immediately: `charactersFrom` and
    `rewriteFrom` moved from Dec 25 to Dec 22, the merge day.
