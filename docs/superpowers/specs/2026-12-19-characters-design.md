# Surveyors: who you are changes where you'll live

Date: 2026-12-19
Status: awaiting approval
Plan: docs/superpowers/plans/2026-12-19-characters.md

## Intent

Right now every player is the same faceless surveyor, so a pick is only about the planet. We want
the person to matter too. You play each year as a named surveyor: a Botanist, a Scientist, a
Planetcracker and so on. Each has a fixed trait for their class and one or two random ones, and those
traits make some planets safer for them and others riskier. In the daily, everyone gets the same
surveyor, so the pick becomes a small matching puzzle: "I'm a Botanist with hay fever, so the vine
world is fine but the spore world isn't." In endless, you keep one surveyor until they die. You find
out what they're good and bad at as you go, and they leave a record when they're gone.

## Goals

- **Daily runs are more strategic:** reading the card now means reading it for *this* surveyor.
- **Endless runs are more rewarding:** a surveyor is someone you get to know, through traits you
  discover and a memorial of the ones you've lost.
- **Alignment is felt:** a well-matched surveyor lives clearly more often on their kind of world,
  and a badly matched one clearly less.
- **Every surveyor gets a face:** a low-poly PS1 portrait, shown on the pick screen and in the planet
  record. Each has a randomly set name to make them more personable.

## Non-goals

- Choosing your surveyor. The daily one is set by the date; endless ones are sent to you.
- Levelling up, gear, or traits that change over a surveyor's life.
- Surveyors changing which planets appear. Planets stay the same for everyone.
- Traits touching lethal dangers or twists that save or doom you.

## Anti-goals (ways it could work and still fail)

- **Traits as hidden percentages.** If a trait is "+10% on ice worlds" you can't plan around it or
  learn it. Every trait names kinds of danger you can spot on the card.
- **Certain outcomes.** A surveyor who can never die on a vine world, or can never live on a spore
  world, turns the pick into a lookup. Traits move the odds, never the certainty.
- **A round you can't win, or can't lose.** Whoever you are, every round has at least one planet you
  live on and one you die on. Alignment only makes the right pick more or less likely to pay off.
- **PIP as a cheat sheet.** If PIP rated planets for your surveyor, the puzzle would solve itself.
- **A safety net so wide the odds are fake.** The round check (below) is a rare correction, not the
  usual way rounds turn out.
- **Rewriting past days.** A day someone has already played never gains a surveyor.

## Approaches

How traits change a year:

1. **Tag rules on dangers (chosen).** A trait names kinds of danger (plants, spores, caves, storms…)
   and makes them less or more likely to kill you. It uses the same machinery as allies and
   counters, so it's readable from the card and the reveal can say why ("Your Green Thumb saw off
   the strangler vines").
2. **A survival bonus per world type.** Simple, but you can't learn it or explain it.
3. **Scripted trait events.** Each trait gets its own events in the diary that decide the year.
   Rich, but a mountain of content, and hard to balance.

I recommended 1 and the user agreed.

How the 1–3 survivors rule holds:

1. **Make planets for the surveyor.** Reroll each round until the surveyor has 1–3 survivors.
   Breaks shared endless rounds, because friends with different surveyors would see different
   planets.
2. **Make planets without the surveyor, and let the odds land where they land.** Shared rounds, but
   a badly matched surveyor could face a round they can't win.
3. **Make planets without the surveyor, then a round check (chosen).** Shared rounds, and if the dice
   leave a surveyor with 0 or 4 survivors, luck turns on one planet to restore 1–3.

The user picked 3: "you should always be able to win or lose, just more likely to win or lose with
good or bad character alignments."

## Decided with the user

- **8 classes:** Botanist, Scientist, Planetcracker, Explorer, Brightwell Rep (the user's), and
  Engineer, Field Medic, Diver (mine, accepted). The Planetcracker replaced the Daredevil at the
  user's request: their traits are about mining and seismic activity.
- **Traits:** each surveyor has their class's fixed trait and 1–2 random traits from the class's pool. Pools should be large (10+) so each variation of a class feels unique.
- **Traits work on harsh dangers only.** Never lethal dangers or twists.
- **Odds, never certainties.** A badly matched surveyor can still survive any planet that's
  survivable for everyone else, just less often. A well-matched one can still die, just less often.
- **Every round has 1–3 survivors for every surveyor.** Rounds stay the same for everyone.
- **Daily:** one surveyor per date, the same for everyone, all traits shown.
- **Endless:** a random surveyor plays until they die, then Brightwell sends a new one. Their fixed
  trait is shown; random traits show as `???` until they first matter. The previous class is omitted from the selection pool so players don't get two scientists back to back.
- **The daily share says the class:** "as the Botanist". It's the same for everyone, so it spoils
  nothing.
- **A crew memorial ships with the feature:** a Records tab of past endless surveyors.

## Design

### Who a surveyor is

- **Class**, a **name** (first name and surname), a **look** (skin tone, suit colour, hair, prop
  colour), the class's **fixed trait** and **1–2 random traits** from the class's pool.
- A surveyor never holds two traits that pull against each other on the same danger (e.g. one that
  protects against spores and one that exposes you to them). Traits that do are marked as clashing.
- The daily surveyor is rolled from the date. Endless surveyors are rolled from the day's run and how
  many have died so far, so the first endless surveyor of a day is the same for everyone, and so is
  the next one after a first death.
- Name and look are rolled separately from traits, so a new name list never changes anyone's traits.

### What a trait does

Each trait does one of three things:

- **Guards** against kinds of harsh danger. An uncountered danger of that kind drops to a small
  chance of killing you (about 8%) instead of being a real threat.
- **Exposes** you to kinds of harsh danger. A danger of that kind becomes a real chance of death
  (about 50%), even when something on the planet would normally protect you.
- **Changes your luck** for every risky danger: careful surveyors halve it, reckless ones raise it
  by more than half.

Today a planet makes one chance roll for a lone harsh danger (25% to die). A surveyor uses that same
roll, compared against their own chance. The chance is kept between about 5% and 60%. Because the
roll is the same number for everyone:

- a guard can only turn a death into a life,
- an expose can only turn a life into a death,
- and a surveyor whose traits match nothing on a planet gets exactly the year anyone else would.

Two uncountered harsh dangers (when neither is guarded), a lethal danger, or a dooming twist still
kill everyone. A saving twist still saves everyone.

### The round check

After the surveyor's fates are worked out:

- **No survivors:** the planet that's survivable without a surveyor and has the lowest death chance
  for this surveyor turns lucky, and they live.
- **Four survivors:** the planet that's deadly without a surveyor and has the highest death chance
  for this surveyor turns unlucky, and they die.

There is always such a planet: traits only ever move a chance roll, so any outcome they changed can
be changed back. The check uses no new randomness, picks the lower slot on a tie, and the reveal
shows it as luck. It must stay rare: a balance test fails if it fires on more than 5% of rounds for
any class.

### The classes (first draft, for the review round)

Trait names and their danger kinds are a first draft. The danger kinds get mapped to real content in
the build (see "Left to the builder").

| Class | Fixed trait | Random pool |
|---|---|---|
| Botanist | **Green Thumb**: guards plants, fungi, spores | Hay Fever (exposes pollen) · Talks to Plants (guards forest) · Forager (guards food shortages) · Homesick (less lucky) |
| Scientist | **Trained Eye**: guards strange life, anomalies | Hasty for Science (exposes alien life, tenants) · Meticulous Notes (careful) · Sample Hoarder (exposes toxic) · Night Owl (guards the dark) |
| Planetcracker | **Rock Sense**: guards quakes, tremors, sinkholes | Blast Happy (exposes rockfalls, cave-ins, crystal shards: you set them off) · Digs Too Deep (exposes what's buried: hollow worlds, buried things, tenants) · Core Sampler (guards volcanic vents, geysers) · Hard Hat (careful) |
| Explorer | **Old Hand**: guards caves, canyons, highlands | Wanderlust (exposes beasts, far from the dome) · Map Hoarder (guards storms, getting lost) · Cautious (careful) · Stubborn (exposes cold) |
| Brightwell Rep | **Company Badge**: guards outposts, Brightwell trouble | Reads the Fine Print (guards contract and tenant trouble) · Soft Hands (exposes cold, heat) · Upbeat (luckier) · Cuts Corners (exposes tech, dome faults) |
| Engineer | **Handy**: guards tech, dome faults, salvage | Tinkerer (exposes machines that wake up) · Over-engineers (guards storms, quakes) · Insomniac (less lucky) · Steady Hands (careful) |
| Field Medic | **First Aid**: guards toxic, disease, bites | Germophobe (guards spores) · Squeamish (exposes beasts, organic worlds) · Calm (careful) · Overworked (less lucky) |
| Diver | **Strong Swimmer**: guards ocean, swamp, water life | Claustrophobic (exposes caves) · Cold-blooded (guards ice) · Daydreamer (exposes reef creatures) · Seasoned (careful) |

Each trait has a one-line plain description for the card, written for a player, not a rules
lawyer: "Good with plants: vines, spores and rot rarely get the better of you."

### Discovering traits in endless

- The fixed trait is always shown. Random traits show as `???`.
- A random trait is learned the first time it matters on the planet you picked: it saved you, it
  raised a danger against you, or one of its lines is in your diary. A toast says so:
  `LEARNED: HAY FEVER`.
- Once learned, it stays shown for that surveyor and in the memorial.
- Traits are never learned from planets you didn't pick (the "own picks only" rule).

### Endless: when a surveyor dies

- The run carries on as now: the run tally and best run don't change.
- After the death's reveal, a short handover: **"{Name} is listed as missing. Brightwell sends
  {New name}, {Class}."**, with the new portrait. Then the next round.
- The fallen surveyor goes into the memorial with: portrait, name, class, years lived, traits learned
  (the rest stay `???`), and the line that killed them.
- Endless surveyors reset at midnight with the run. The memorial keeps them.

### Where the surveyor shows

- **Pick screen:** a strip above the planets: portrait (slowly turning, still when motion is off),
  `NAME · CLASS`, and traits as chips. Tapping a chip shows its one-line description. Endless adds
  how many years this surveyor has lived.
- **Reveal and planet record:** a Surveyor block: still portrait, name, class, traits. When a trait
  decided the year, the "why" panel says so in one line.
- **Album snapshots** keep the surveyor as they were, never redrawn from new content.
- **Incident Register:** a first-time death records which class died.
- **Records → Crew:** the memorial. Endless surveyors only, newest first.
- **Share (daily):** "as the {Class}". Nothing about traits or planets.
- **Help:** one page on surveyors and traits.

### The portrait

A low-poly bust in the same look as the ships: flat shading, ordered dithering, hard pixel edges,
in a tiny canvas scaled up. Head, helmet or visor, shoulders, and one prop per class: a seedling jar
for the Botanist, goggles and a clipboard for the Scientist, a hard hat with a lamp and a pickaxe over the shoulder
for the Planetcracker,
a wide-brim hat for the Explorer, a tie, badge and big grin for the Brightwell Rep, a welding visor
for the Engineer, a cross armband for the Field Medic, a bubble helmet for the Diver.

### Diary

Each trait gets a line for when it saves you, a line for when it gets you, and two or three quiet-day
lines in that person's voice. A quiet-day trait line takes the place of a generic line; it never
makes the diary longer. Trait lines are written to the `writing-planet-content` rules and go
through a review round.

## Constraints

- **Days already played never change.** Surveyors start on a `charactersFrom` date, set to the
  deploy day and confirmed with the user. Earlier rounds have no surveyor.
- **Planets are the same for everyone.** The surveyor only changes outcomes.
- **Nothing before the pick gives the fate away.** The card shows traits, never "good for you" or
  "bad for you" on a planet. PIP ignores the surveyor.
- **Endless never touches daily stats.**
- **Storage never stops the game.** A run saved before surveyors existed resumes with the first
  surveyor of the day.
- **Balance:** survival stays 35–50% per planet across all surveyors and for each class. Each trait
  changes the outcome of 3–15% of planets. A class lives at least 10 points more often on its home
  worlds than its average. The round check fires on 5% of rounds or fewer.
- **Phone baseline 412 × 915**, no sideways scrolling, the `ps1-ui-style` rules.

Mobile view screen real estate is very constrained which will impact the design and UX of this feature. The game's UI in mobile view is up for consideration to redesign to be more pleasant to use.

## Left to the builder

- **Mapping danger kinds to content.** Traits need dangers labelled by kind. That label goes in a new
  field only traits read, so it can't change any planet. Audit the dangers, label them, and tune the
  trait lists until the balance numbers hold.
- **Seismic dangers are thin.** Quakes, tremors, sinkholes and mining turn up in only about 15
  places in the content today, so Rock Sense may not reach its home-worlds balance target. If the
  audit shows that, add a small batch of seismic dangers (new content, so it only appears from
  the deploy date on) and write it to the `writing-planet-content` rules.
- The exact chances (about 8%, 50%, 5–60%, careful and reckless multipliers), tuned against the
  balance tests.
- Name lists, the look options, and portrait details within the style.
- Layout and styling of the surveyor strip, the handover and the Crew tab.
- Test details beyond the plan's Review Focus list.
