// Diary lines for surveyor traits (js/fate.js, traitLines). `saved`: a guard or a careful streak
// saw a danger off; `got`: an expose or a reckless streak let it get you, said after its last
// warning; `quiet`: a quiet day in that person's voice, told in place of a generic line.
//
// Rules for `saved` and `got` (tests/surveyor.test.js checks the first three):
// - A trait that guards or exposes kinds tags every line with the `kinds` it fits, and between
//   them the lines cover every kind the trait names. The line told is one that fits the danger.
// - Name the thing: no bare "it" or "its" ("It is dark" is fine), no "when it happens".
// - A luck trait (risk) has plain lines that hang on "the warnings" the diary has just shown,
//   and say what you did about them. They are told only when the diary has shown a warning.
// - Lean on nothing a planet may lack (no caves, outposts, hills or soil: shaped worlds have
//   none), and read in second person.
export const TRAIT_LINES = {
  // ── Botanist ──
  'green-thumb': {
    saved: [
      { kinds: ['plants', 'forest', 'swamp', 'organic'], text: 'You know growth like this from the field. You cut back everything round the dome at the root, burn the cuttings, and the green stays back.' },
      { kinds: ['fungus'], text: 'You know {thing} from the textbooks. You seal the vents with wet cloth, and the bloom dies back outside.' },
      { kinds: ['spores'], text: 'You know these spores from the textbooks. You seal the vents with wet cloth, and the cloud drifts past outside.' },
      { kinds: ['food', 'disease'], text: 'You know which leaves settle a fever and which roots are safe to eat. You live on them until the sickness passes.' },
    ],
    quiet: ['You pot a cutting in a ration tin and give it a name. It is doing better than you are.', 'You press a leaf in your notebook and write three pages about it. Nobody will ever read them.'],
  },
  'hay-fever': {
    got: [
      { kinds: ['pollen', 'air', 'toxic'], text: 'Your eyes stream and your throat closes in the bad air. Blind and wheezing, you cannot find the dome door in time.' },
      { kinds: ['radiation', 'volcanic'], text: 'The ash and the glare set you sneezing so hard you cannot see your feet. You stumble the wrong way, into the worst of the heat.' },
    ],
    quiet: ['You sneeze forty times before breakfast. You count.', 'You run out of tissues and start on the spare socks.'],
  },
  'talks-to-plants': {
    saved: [
      { kinds: ['mind'], text: 'The voices start up again. You answer them politely, the way you talk to seedlings, and the voices lose interest.' },
      { kinds: ['anomaly'], text: 'You treat each impossible thing like a strange new plant: note the details, give a name, leave well alone. None of them gets to you.' },
    ],
    quiet: ['You tell the dome plant about your day. It does not interrupt, which is more than most people manage.', 'You sing to the cress. It comes up a day early. You decide this proves something.'],
  },
  'forager': {
    saved: [
      { kinds: ['toxic', 'disease'], text: 'You know which leaves draw poison out of a wound and which water is safe to drink. That knowledge carries you through the sickness.' },
      { kinds: ['air'], text: 'You tie a mask of damp leaves over your face, the way your field guide showed you, and the bad air passes you by.' },
    ],
    quiet: ['You find something edible growing behind the dome and eat it raw. It is mostly fine.', 'You make tea from a weed. It is the best thing you have tasted all year.'],
  },
  'homesick': {
    got: ['The warnings were all there. You were crouched over a new leaf for three hours and never looked up.', 'You meant to pack up when the warnings started. There was one more flower to press first.'],
    quiet: ['You spend a whole morning drawing one leaf. The leaf is worth it.', 'You forget lunch, then dinner, watching a seed split open.'],
  },
  'wanders-off': {
    got: [
      { kinds: ['lost'], text: 'You go out past the last marker for one more sample. By dark you have no idea where the dome is.' },
      { kinds: ['terrain'], text: 'You lean out over the edge for a seedhead just out of reach. The ground goes before you can step back.' },
      { kinds: ['beasts'], text: 'You follow a trail of chewed leaves for an hour, to see what ate them. At the end of the trail you meet {thing}.' },
      { kinds: ['ocean'], text: 'You wade out for a weed on the tideline, and the sea comes back in faster than you can wade.' },
    ],
    quiet: ['You follow an odd seedhead for half a day and come back with nine samples and no lunch.', 'You go out for one sample and come back at dusk with forty.'],
  },
  'soil-nerd': {
    saved: [
      { kinds: ['quake', 'rockfall', 'terrain'], text: 'You read the cracks in the ground like a page. You move the dome the night before the ground moves.' },
      { kinds: ['buried'], text: 'You know disturbed ground at a glance. You keep well off the patch where something is digging up from below.' },
    ],
    quiet: ['You spend the afternoon sorting dust by colour. It is very satisfying.', 'You take the ground\'s temperature every hour, and draw a lovely graph.'],
  },
  'patient': {
    saved: ['At the first warnings you treat the dome like a greenhouse: vents shut, seals checked. The bad spell passes outside.'],
    quiet: ['You check every seal in the dome before breakfast, like the vents in a greenhouse.', 'You write down the temperature at dawn and dusk. Nobody asked you to.'],
  },
  'allergic-to-fur': {
    got: [
      { kinds: ['beasts', 'alien', 'bites'], text: 'One loud sneeze behind the dome is enough to bring {thing} straight to you.' },
      { kinds: ['water-life'], text: 'Something scaly brushes your leg in the shallows. You sneeze so hard you go under, right in front of {thing}.' },
      { kinds: ['ocean'], text: 'A wave of salt spray catches you full in the face. You sneeze so hard you go under, and stay under too long.' },
    ],
    quiet: ['Something brushes past the dome in the night. You sneeze until morning.', 'You find a tuft of something on the airlock and break out in hives.'],
  },
  'weather-eye': {
    saved: [
      { kinds: ['storms'], text: 'You smelt the storm coming two days ago, battened down the dome, and slept through the worst of the weather.' },
      { kinds: ['heat'], text: 'You saw the heatwave coming in the way the leaves curled. You were inside with the shades down before the worst of the heat.' },
    ],
    quiet: ['You watch the sky all evening and write down what it will do tomorrow. It does.', 'You hang a strip of paper outside to read the wind. It is better than the dome\'s sensors.'],
  },
  'sun-lover': {
    got: [
      { kinds: ['cold', 'ice'], text: 'You grew up under glass at twenty degrees. This cold gets into your bones, you stop thinking clearly, and then you stop moving.' },
      { kinds: ['dark'], text: 'Weeks without sun and you wilt like a seedling in a cupboard. You stop eating, stop going out, and stop noticing the danger.' },
      { kinds: ['storms'], text: 'You have only ever watched weather through glass. Out in the storm you have no idea what to do, so you do the wrong thing.' },
    ],
    quiet: ['You sit in the one patch of sun for an hour, like a cat.', 'You wear both jumpers and your sleeping bag to breakfast.'],
  },

  // ── Scientist ──
  'trained-eye': {
    saved: [
      { kinds: ['alien'], text: 'You have read about {thing} in the journals. You know how they hunt, and you give them nothing to find.' },
      { kinds: ['anomaly', 'crystal'], text: 'You note every wrong detail until you can see the rule behind the strangeness. Once you know the rule, you never break the rule.' },
      { kinds: ['radiation'], text: 'Your counter clicks faster each day. You plot the curve, move the dome out of the hot zone, and live.' },
    ],
    quiet: ['You spend the day measuring something nobody asked you to measure. The numbers are beautiful.', 'You write a paper in your head. It is going to change everything, if anyone ever reads it.'],
  },
  'hasty-for-science': {
    got: [
      { kinds: ['tenants', 'machines'], text: 'You open up {thing} to see how the insides work, and wake everything inside.' },
      { kinds: ['tech'], text: 'You take your own kit apart to find out why the kit keeps failing. Now the kit fails in pieces, all over the floor.' },
      { kinds: ['buried'], text: 'You dig out the buried thing for a better sample. Whatever was down there was not finished being buried.' },
      { kinds: ['mind'], text: 'You stay out to record the strange sound properly. By the time you have a clean recording, you cannot get away from the sound.' },
    ],
    quiet: ['You take apart something old to see how it works. You have a few bits left over.', 'You find a panel with one button on it. You press it. Nothing happens. You are a bit disappointed.'],
  },
  'meticulous-notes': {
    saved: ['Your notes say these warnings came before, and when, and what you did. You do the same again, and the danger passes.'],
    quiet: ['You file your notes by date, then by colour, then by date again.', 'You count your supplies twice and get the same number both times. A good day.'],
  },
  'sample-hoarder': {
    got: [
      { kinds: ['toxic'], text: 'One of your sample jars has been leaking fumes for a week. You find out what was in the jar the hard way.' },
      { kinds: ['air'], text: 'You crack the dome seal to bottle a sample of the outside air, and seal up again too late.' },
      { kinds: ['disease', 'fungus', 'spores'], text: 'The mould in jar forty has got out of the jar and into your lungs.' },
      { kinds: ['bites'], text: 'You kept a live sample of {thing} in a jar, for study. In the night the sample gets out and comes looking for you.' },
    ],
    quiet: ['You label forty new jars. You are running out of shelf.', 'Something in jar thirty-one has started to glow. You give it a gold star.'],
  },
  'night-owl': {
    saved: [
      { kinds: ['dark'], text: 'You work all night anyway. When the dark turns dangerous, you are awake, dressed and ready.' },
      { kinds: ['cold', 'ice'], text: 'You are up at four, as always, when the deep cold comes. You have the heater lit before the frost reaches you.' },
      { kinds: ['storms'], text: 'The storm hits at midnight. You are already up, working, and the dome is tied down before the worst of the wind.' },
    ],
    quiet: ['You work through the night and go to bed at dawn, very pleased.', 'You watch the stars until four. You name one after yourself.'],
  },
  'rad-safety': {
    saved: [
      { kinds: ['air', 'toxic'], text: 'Your badge goes yellow, then orange. You trust the badge, seal the suit and get indoors before the fumes reach you.' },
      { kinds: ['heat'], text: 'Your badge marks the heat climbing hour by hour. You go in at the first warning tone and stay in.' },
    ],
    quiet: ['You check your badge, then check it again. It is fine. You check it again.', 'You read the suit manual in bed, for fun.'],
  },
  'absent-minded': {
    got: [
      { kinds: ['lost', 'terrain'], text: 'You are working through an equation and stop watching your feet. When you look up, the dome is gone, and so is the ground.' },
      { kinds: ['gravity'], text: 'You forget the gravity again and stand up too fast, mid-thought. Your legs fold under you.' },
      { kinds: ['ocean'], text: 'You walk the shore doing a sum on your fingers, and do not notice the tide until the sea is round your chest.' },
      { kinds: ['storms'], text: 'You go out to check an instrument with the storm warning still flashing. You forgot to read the screen.' },
    ],
    quiet: ['You find your other glove in the fridge.', 'You make two cups of tea and forget both.'],
  },
  'lab-rat': {
    got: [
      { kinds: ['storms'], text: 'Nobody taught you what to do out here when the storm turns. You stand in the open, working out a plan, for too long.' },
      { kinds: ['cold', 'ice'], text: 'In the lab the cold came with a dial. Out here you do not notice the frostbite until your hands stop working.' },
      { kinds: ['heat'], text: 'The heat climbs past any number you have tested. You keep working, the way you would in the lab, until you fall over.' },
    ],
    quiet: ['You try to measure the weather and the weather wins.', 'You miss your lab, where the air did what it was told.'],
  },
  'chemist': {
    saved: [
      { kinds: ['toxic', 'air', 'volcanic'], text: 'You smell the fumes before the alarms do, mix up a filter from the kit, and breathe easy.' },
      { kinds: ['disease'], text: 'You run the fever through your test kit, find the cause, and brew something that knocks the sickness back.' },
    ],
    quiet: ['You mix something in a mug that fizzes and turns blue. You are not sure what it is for.', 'You test the water six ways and write the results on the wall.'],
  },
  'desk-bound': {
    got: [
      { kinds: ['beasts', 'bites', 'water-life'], text: 'Nothing in your books looks like {thing} up close. You are still trying to name what you are seeing when the attack comes.' },
      { kinds: ['plants', 'forest'], text: 'You wade in to identify {thing} from a diagram in your book, and the growth closes round you.' },
      { kinds: ['ocean'], text: 'You have studied waves on paper for years. The real sea comes in faster than any figure in your notes.' },
    ],
    quiet: ['You see a real animal for the first time and drop your clipboard.', 'You try to draw a living thing. It will not hold still.'],
  },
  'overconfident': {
    got: ['You have a theory about the warnings, and you go out to test the theory in person. The theory is wrong.'],
    quiet: ['You explain your theory to the dome. The dome does not argue. You take that as agreement.', 'You win an argument with yourself.'],
  },

  // ── Planetcracker ──
  'rock-sense': {
    saved: [
      { kinds: ['quake', 'rockfall', 'terrain'], text: 'You feel the tremor through your boots a minute before the ground goes, and you are already standing somewhere solid.' },
      { kinds: ['buried', 'crystal'], text: 'You know how this ground breaks. You are on the far side of camp when the crust opens.' },
    ],
    quiet: ['You knock on the ground with a hammer and listen. You do this for most of the morning.', 'You find a lovely chip of something and keep it in your pocket all day.'],
  },
  'blast-happy': {
    got: [
      { kinds: ['machines', 'tenants'], text: 'You set a small charge to get a look inside {thing}. The blast wakes everything up, all at once.' },
      { kinds: ['dome'], text: 'You set off a charge too near the dome, to save a walk. The frame cracks, and the planet comes in.' },
      { kinds: ['heat'], text: 'You blast a vent open to see what is under the crust. The heat comes up through the hole faster than you can run.' },
    ],
    quiet: ['You blow up something big just to see what is inside. Mostly more of it.', 'You count your charges. You have more than you are supposed to.'],
  },
  'digs-too-deep': {
    got: [
      { kinds: ['tenants', 'alien'], text: 'You keep digging past where you should have stopped, and dig straight into {thing}.' },
      { kinds: ['dark'], text: 'You keep digging down into the dark long after you should have stopped. Something down there was waiting for a light.' },
      { kinds: ['anomaly', 'mind'], text: 'You dig down to find the source of the strangeness. Down there, the strangeness finds you.' },
    ],
    quiet: ['You dig a hole to see what is under the dome. Then a deeper one.', 'You find something old and buried and decide not to mention it in your report.'],
  },
  'core-sampler': {
    saved: [
      { kinds: ['volcanic', 'heat'], text: 'You have stood closer to worse heat than this. You read the vents, time the bursts, and walk out between them.' },
      { kinds: ['toxic'], text: 'You know the smell of bad gas from the drill head. You are masked and upwind before the fumes arrive.' },
    ],
    quiet: ['You warm your lunch on a hot vent and feel very clever.', 'You drill a core sample and stand it in the corner like a trophy.'],
  },
  'hard-hat': {
    saved: ['When the warnings start, you do what you always do: helmet on, line clipped, seals checked. The danger passes you by.'],
    quiet: ['You polish your helmet. It does not need it.', 'You run a safety drill on your own and time yourself. A personal best.'],
  },
  'night-blind': {
    got: [
      { kinds: ['dark'], text: 'After dark you cannot see your own hands, and you never see the danger coming.' },
      { kinds: ['cold', 'ice'], text: 'In the white-out you cannot see a thing. You walk the wrong way from the dome and keep walking.' },
      { kinds: ['storms'], text: 'In the thick of the storm you cannot see a thing. You walk the wrong way from the dome and keep walking.' },
    ],
    quiet: ['You walk into the airlock door again. It is getting dark earlier.', 'You go to bed at sunset, because what else is there.'],
  },
  'deaf-as-a-post': {
    saved: [
      { kinds: ['mind'], text: 'Whatever pulls at minds here works partly through the ears. You hear none of the call, and shrug off the rest.' },
      { kinds: ['storms'], text: 'The thunder shakes the dome all night. You hear none of the racket, sleep soundly, and fix the damage in the morning.' },
    ],
    quiet: ['The dome alarm goes off for an hour before you notice.', 'You read your music instead of listening to it. It is still good.'],
  },
  'heavy-lifter': {
    saved: [
      { kinds: ['gravity'], text: 'The gravity pins everyone else to the floor. You carry the water up anyway, every day.' },
      { kinds: ['beasts', 'bites'], text: 'You take a charge from {thing} full in the chest, and just stand there. A second charge, and you are still standing.' },
      { kinds: ['rockfall'], text: 'A boulder comes down on the path and pins your leg. You lift the boulder off yourself and walk home.' },
    ],
    quiet: ['You move the supply crates around the dome for exercise.', 'You carry the generator outside by yourself, to get a better view.'],
  },
  'claim-jumper': {
    got: [
      { kinds: ['contract', 'brightwell', 'tech'], text: 'You have stretched the contract once too often. The Brightwell systems lock you out, by the book, at the worst moment.' },
      { kinds: ['machines'], text: 'You have been stripping parts off {thing} for a claim of your own, and today you pay for every missing part.' },
      { kinds: ['mind', 'lost'], text: 'You go out after a claim nobody else knows about. Nobody else knows where you went, either.' },
    ],
    quiet: ['You mark a claim of your own on the map, in pencil, very small.', 'You find something valuable and quietly leave it out of the report.'],
  },
  'short-fuse': {
    got: ['The warnings are all there, but the tonnage is due on Friday. You go out for one more load.'],
    quiet: ['You work out how far behind quota you are. Then you stop working that out.', 'A Brightwell memo asks about your tonnage. You put the memo in the stove.'],
  },
  'iron-lungs': {
    saved: [
      { kinds: ['air', 'toxic', 'spores'], text: 'The air is foul. You cough, spit and keep going. Thirty years of dust have made you hard to poison.' },
      { kinds: ['disease'], text: 'The fever settles on your chest, and your chest has seen thirty years of dust. You cough for a week and shake the fever off.' },
    ],
    quiet: ['You take off your mask for a moment, to smell the place. It smells awful. You feel at home.', 'You cough for an hour and feel fine.'],
  },

  // ── Explorer ──
  'old-hand': {
    saved: [
      { kinds: ['terrain'], text: 'You have crossed worse ground than this, twice, in worse boots. You rope up, take the slope slow and get home.' },
      { kinds: ['storms', 'cold'], text: 'You do what you always do in bad weather: slow down, look twice and keep your back to the wind. That is enough.' },
    ],
    quiet: ['You tell the dome a story about a mountain you climbed once. The story is better every time.', 'You re-lace your boots the old way and feel ready for anything.'],
  },
  'wanderlust': {
    got: [
      { kinds: ['lost'], text: 'You only wanted to see what was over the next ridge. There was always another ridge, and then no way back.' },
      { kinds: ['beasts', 'alien'], text: 'You follow strange tracks further than anyone should, all the way to {thing}.' },
      { kinds: ['tenants'], text: 'You find the old owners\' door and go through, to see. Nobody had opened that door in a very long time, for a reason.' },
    ],
    quiet: ['You walk to the edge of the map and keep going for a bit.', 'You pack a bag for a long walk and look at it all evening.'],
  },
  'map-hoarder': {
    saved: [
      { kinds: ['lost'], text: 'Everything looks wrong and every landmark has moved. You get out your maps, and the maps know the way home.' },
      { kinds: ['anomaly', 'mind'], text: 'The land plays tricks and the voices give directions. You trust your map instead, and the map is right.' },
    ],
    quiet: ['You draw a map of the dome. It is very detailed.', 'You add a new valley to your map and give it your middle name.'],
  },
  'cautious': {
    saved: ['You have seen signs like these on other trails. You turn back at the first warnings, and by the time the danger comes you are home.'],
    quiet: ['You do not go out today. It is probably nothing. Probably.', 'You check the weather, the seals and the door, twice each.'],
  },
  'stubborn': {
    got: [
      { kinds: ['toxic', 'air', 'disease'], text: 'You still will not wear the mask. You are proved wrong, slowly, and then all at once.' },
      { kinds: ['radiation'], text: 'You will not wear the heavy suit in this glare. The burns come up a week later, and do not go down.' },
    ],
    quiet: ['The dome tells you to wear your mask. You tell the dome where to put the mask.', 'You argue with the safety manual and win.'],
  },
  'tracker': {
    saved: [{ kinds: ['beasts', 'bites', 'alien'], text: 'You read the tracks round the dome, stay downwind, and keep out of the way of {thing} all year.' }],
    quiet: ['You find a track you don\'t know and follow it for a mile, for fun.', 'You sit very still for an hour and something small comes to look at you.'],
  },
  'trophy-hunter': {
    got: [
      { kinds: ['beasts', 'bites', 'alien'], text: 'You stalk {thing} for a trophy photo. You get close enough. Then closer.' },
      { kinds: ['water-life'], text: 'You row out after {thing} for a photo, and they come up under the boat.' },
      { kinds: ['ocean'], text: 'You row out past the breakers for a photo of the biggest wave of the year. The wave gets a better photo of you.' },
      { kinds: ['plants'], text: 'You cut your way in for a photo of {thing}. The thicket closes behind you.' },
    ],
    quiet: ['You measure a track with your boot and grin.', 'You clear a space on the dome wall for a trophy.'],
  },
  'thrill-seeker': {
    got: ['Anyone else would read the warnings and stay in. You read the warnings and go out for a closer look.'],
    quiet: ['You walk along the edge of something high, just because.', 'You are bored, which for you is dangerous.'],
  },
  'desert-born': {
    saved: [
      { kinds: ['heat', 'radiation', 'volcanic'], text: 'The heat would flatten anyone else. You slow right down, cover up, drink and wait. Like home.' },
      { kinds: ['air'], text: 'The air is thin and dry, like the high desert at home. You walk slowly, breathe slowly, and never run short.' },
    ],
    quiet: ['You sit out in the full sun at noon and feel almost normal.', 'You wrap a scarf round your face the way your gran showed you.'],
  },
  'sea-legs': {
    saved: [
      { kinds: ['ocean', 'swamp', 'water-life'], text: 'The water comes up round you, fast and rough. You have kept your feet on worse decks, and you keep them now.' },
      { kinds: ['ice'], text: 'The ice tips and cracks under you. You ride the floe the way you rode a deck, and step off on the far side.' },
    ],
    quiet: ['You tie knots for an hour while you think.', 'You stand at the dome window and pretend it is a porthole. You feel happy for the first time in weeks.'],
  },
  'bad-knees': {
    got: [
      { kinds: ['quake', 'rockfall', 'buried'], text: 'The ground starts to go and you try to run. Your knees have other ideas.' },
      { kinds: ['gravity'], text: 'In this gravity every step is a climb. Your knees give out on the walk back to the dome.' },
      { kinds: ['beasts', 'machines'], text: 'You see {thing} coming and try to run. Your knees have other ideas.' },
    ],
    quiet: ['Your knees tell you it will rain. It does not, but they still hurt.', 'You take the long way round, which is flatter.'],
  },

  // ── Brightwell Rep ──
  'company-badge': {
    saved: [
      { kinds: ['tech', 'machines'], text: 'You know this fault from the training video: model, symptom and fix. You do what the video says, and the kit settles down.' },
      { kinds: ['dome'], text: 'You know the SunnyDome\u2122 manual by heart. You find the page for this, do exactly what the page says, and the dome holds.' },
      { kinds: ['brightwell', 'contract'], text: 'You call the Brightwell helpline. You used to work in that department. They walk you through, step by step.' },
      { kinds: ['tenants'], text: 'You know {thing} from a Brightwell acquisitions file. You know which switch to leave alone.' },
    ],
    quiet: ['You fill in a customer satisfaction form for yourself. Ten out of ten.', 'You straighten your badge before going outside. Standards matter.'],
  },
  'fine-print': {
    saved: [
      { kinds: ['mind', 'anomaly'], text: 'Strange things start happening. You find the clause on "unexplained occurrences", follow the clause to the letter, and live.' },
      { kinds: ['lost'], text: 'Clause 14(c): if lost, stay by your beacon. You stay by the beacon until the dust clears and the dome lights come back into view.' },
    ],
    quiet: ['You read your contract again and find a typo. You report it.', 'You find a clause about "unexplained occurrences". You underline it.'],
  },
  'soft-hands': {
    got: [
      { kinds: ['cold', 'ice'], text: 'Real cold, for the first time in your life. Nothing in your office prepared you, and your hands give out first.' },
      { kinds: ['heat'], text: 'Real heat, with no air conditioning. Nothing in your office prepared you, and you are flat on the floor by noon.' },
      { kinds: ['storms'], text: 'Real weather, with nobody to call. You try to hold the dome door shut against the storm, and your soft hands let go.' },
    ],
    quiet: ['You get a blister from the airlock handle.', 'You put moisturiser on twice. The air out here is very drying.'],
  },
  'upbeat': {
    saved: ['When the warnings come, you follow the safety procedure to the letter, step by step. The procedure works.'],
    quiet: ['You re-read the safety procedure before bed. Section four is your favourite.', 'You laminate the emergency checklist and stick a copy on every wall.'],
  },
  'cuts-corners': {
    got: [
      { kinds: ['air', 'toxic', 'volcanic'], text: 'You skipped the suit check this morning to save time. The seal you didn\'t check is the one that goes.' },
      { kinds: ['radiation'], text: 'You skipped the visor check to hit your targets. The filter you didn\'t check lets the glare straight in.' },
    ],
    quiet: ['You tick every box on the safety form without reading it.', 'You save twenty minutes by skipping the filter check. Efficiency!'],
  },
  'expense-account': {
    saved: [
      { kinds: ['food'], text: 'The ration packs go bad, but you packed a luxury hamper on the company card. You eat well until the supply drop.' },
      { kinds: ['cold', 'ice', 'heat'], text: 'You put the premium climate unit on the company card. The dome stays at twenty degrees while the weather rages outside.' },
      { kinds: ['disease'], text: 'You packed the good medicine on the company card. You are dosed and resting while the fever burns out.' },
    ],
    quiet: ['You eat the luxury biscuits. You will claim them as stationery.', 'You test the premium heater. It is very premium.'],
  },
  'skips-the-manual': {
    got: [
      { kinds: ['storms'], text: 'There was a storm drill for exactly this. You skipped the drill to catch an early shuttle.' },
      { kinds: ['quake'], text: 'There was a quake drill for exactly this. You skipped the drill to catch an early shuttle.' },
      { kinds: ['volcanic'], text: 'There was an eruption drill for exactly this. You skipped the drill to catch an early shuttle.' },
      { kinds: ['ocean'], text: 'There was a flood drill for exactly this. You skipped the drill to catch an early shuttle.' },
    ],
    quiet: ['You use the safety manual to prop up a wobbly table.', 'You press a button to see what it does. Nobody tells you.'],
  },
  'sales-patter': {
    saved: [{ kinds: ['alien', 'beasts'], text: 'Face to face with {thing}, you start talking, warmly, about the company\'s values. Before long you are alone again.' }],
    quiet: ['You pitch a timeshare to a passing creature. It seems interested.', 'You rehearse your sales talk for the dome.'],
  },
  'indoor-type': {
    got: [
      { kinds: ['beasts', 'bites', 'alien'], text: 'You find {thing} at the dome door, scream, run the wrong way and trip over the doorstep.' },
      { kinds: ['plants', 'forest', 'fungus'], text: 'You brush against {thing}, scream, run the wrong way and fall into the thick of the growth.' },
      { kinds: ['ocean'], text: 'A wave wets your shoes, and you scream and run the wrong way. The next wave is bigger.' },
    ],
    quiet: ['Something with legs walks past the window. You stay in all day.', 'You go outside for ten minutes and count that as a big step.'],
  },
  'premium-suit': {
    saved: [{ kinds: ['radiation', 'toxic', 'air'], text: 'The filters in the executive suit go deep red, then hold. You will mention this in your review.' }],
    quiet: ['You polish the gold trim on your helmet.', 'You read the suit\'s brochure. It is nicer than the planet\'s.'],
  },
  'panics': {
    got: ['You have never seen warnings like these outside a training slide. You freeze in the doorway, and then you run the wrong way.'],
    quiet: ['A light flickers. You panic for an hour. It was a light.', 'You ring the helpline to ask if the noise outside is normal. The hold music is normal.'],
  },

  // ── Engineer ──
  'handy': {
    saved: [
      { kinds: ['tech', 'dome'], text: 'The kit breaks, of course. You fix the fault with tape and a spoon, and the repair holds just long enough.' },
      { kinds: ['machines', 'tenants'], text: 'You strip {thing} down, swear at the parts, and rebuild the lot better than Brightwell ever did.' },
      { kinds: ['salvage'], text: 'You strip the wreckage for parts, swear at all of them, and build something safer than Brightwell ever sold.' },
    ],
    quiet: ['You fix the dome\'s squeaky door. Then you fix the quiet one too.', 'You build a toaster out of spare parts. It works, mostly.'],
  },
  'tinkerer': {
    got: [
      { kinds: ['air', 'toxic'], text: 'You made a few improvements to your suit last week. One of the improvements was a mistake, and the bad air finds the gap.' },
      { kinds: ['heat', 'radiation'], text: 'You took the cooling pack out of your suit to fit a better fan. The better fan is no match for this heat.' },
    ],
    quiet: ['You take your suit apart to improve it. It now has a cup holder.', 'You add a second fan to your helmet. It is very breezy.'],
  },
  'grease-monkey': {
    saved: [
      { kinds: ['heat', 'volcanic', 'radiation'], text: 'Hot, loud and shaking: an engine room, basically. You know engine rooms. You get through.' },
      { kinds: ['storms'], text: 'The storm shakes the dome like an engine at full revs. You have slept through worse in an engine room, and you sleep through the storm.' },
    ],
    quiet: ['You oil every hinge in the dome. They purr.', 'You lie under the generator for an hour, happy.'],
  },
  'over-engineers': {
    saved: [{ kinds: ['storms', 'quake', 'rockfall'], text: 'Everything shakes, but you bolted the dome down twice. Then a third time. The anchors hold.' }],
    quiet: ['You add a fourth bolt to the dome anchors. Just in case.', 'You build a shelf that could hold a car.'],
  },
  'insomniac': {
    got: ['Weeks of three-in-the-morning repairs catch up with you. You read the last warning half asleep, and fix the wrong thing.'],
    quiet: ['You fix things at three in the morning, because you are awake anyway.', 'You count the bolts in the ceiling. Again.'],
  },
  'steady-hands': {
    saved: ['When the warnings come, your hands do not shake. You finish the repairs, slowly, while everything comes down around you.'],
    quiet: ['You solder a circuit the size of a fingernail. Perfect.', 'You stack the ration tins in a tower. It does not fall.'],
  },
  'welder': {
    saved: [
      { kinds: ['cold', 'ice', 'dark'], text: 'You keep the torch lit through the worst of the cold and the dark. Light, heat and a bit of welding: you are fine.' },
      { kinds: ['heat', 'air'], text: 'You weld a second skin over the weak panels. The heat and the bad air stay on the far side of the steel.' },
    ],
    quiet: ['You weld your initials into the dome frame.', 'You warm your hands on the torch and think about nothing.'],
  },
  'burnt-fingers': {
    got: [
      { kinds: ['bites', 'beasts', 'alien', 'water-life'], text: 'You reach out to touch {thing}, to see what happens. You find out.' },
      { kinds: ['plants'], text: 'You reach into {thing} to see how the trap works. The trap works.' },
      { kinds: ['heat'], text: 'You put a hand flat on the glowing ground to feel the heat. You pull back a hand you cannot use.' },
    ],
    quiet: ['You touch the kettle to see if it is hot. It is.', 'You put plasters on three fingers and carry on.'],
  },
  'cheap-seals': {
    got: [
      { kinds: ['air', 'toxic', 'spores', 'disease'], text: 'The seals you bought cheap finally give. You hear the hiss, and then you breathe in the bad air.' },
      { kinds: ['swamp'], text: 'The cheap seals on your boots let the swamp in. The rot starts at your toes.' },
    ],
    quiet: ['You tape over a seal that whistles.', 'You find a seal on your suit marked "Not for use in atmosphere". Huh.'],
  },
  'radio-ham': {
    saved: [
      { kinds: ['lost', 'anomaly'], text: 'Everything out there is playing tricks. Your little beacon keeps beeping, and you follow the beeps home.' },
      { kinds: ['mind'], text: 'The voices come in on every channel. You know static when you hear static, and you tune the voices out.' },
    ],
    quiet: ['You talk to a radio ham three systems away. He has a cat.', 'You build a better aerial out of a coat hanger.'],
  },
  'clumsy': {
    got: [
      { kinds: ['terrain', 'gravity', 'rockfall'], text: 'Crossing the bad ground, you trip, drop the safety line and fall, in that order.' },
      { kinds: ['ocean', 'ice'], text: 'You slip on the wet edge, drop the safety line and go in, in that order.' },
      { kinds: ['storms'], text: 'In the storm you drop the tie-down rope, then the dome pegs, then your footing.' },
    ],
    quiet: ['You drop your toolbox on your foot. Twice.', 'You knock your tea over the logbook. It is mostly tea now.'],
  },

  // ── Field Medic ──
  'first-aid': {
    saved: [
      { kinds: ['bites'], text: 'You get bitten, a little, by {thing}. You clean the wound, dose yourself and dress the bite before infection sets in.' },
      { kinds: ['toxic'], text: 'You know the poison from the first symptom, and the antidote from the second.' },
      { kinds: ['disease', 'spores', 'fungus'], text: 'You run a fever for a week, treat yourself as you would treat anyone else, and come out the far side.' },
    ],
    quiet: ['You restock the medical kit and label everything twice.', 'You take your own pulse for fun. Steady.'],
  },
  'germophobe': {
    saved: [
      { kinds: ['plants', 'forest', 'swamp'], text: 'You scrub, spray and seal everything, and nothing growing gets a grip on you.' },
      { kinds: ['water-life', 'ocean'], text: 'You boil every drop of water and scrub your suit after every wade. Whatever lives in the water never gets into you.' },
    ],
    quiet: ['You wipe down the dome. Then you wipe down the wipes.', 'You wash your hands nineteen times before lunch.'],
  },
  'squeamish': {
    got: [
      { kinds: ['alien', 'beasts', 'water-life'], text: 'You come face to face with {thing}, wet and alive and moving towards you. You freeze.' },
      { kinds: ['organic', 'buried'], text: 'Something soft and pale comes up through the floor. You freeze, and do not move until far too late.' },
      { kinds: ['tenants'], text: 'The old owners are still in there, what is left of them. You cannot bring yourself to look, so you never see the danger behind them.' },
    ],
    quiet: ['Something oozes under the airlock door. You stay in bed.', 'You find a strange shell and cannot bring yourself to touch it.'],
  },
  'calm': {
    saved: ['You sort the warnings like patients, worst first, and deal with each in turn. None of them gets past you.'],
    quiet: ['You sort the supplies by how badly you would need them. Beans are near the top.', 'You make a list of everything that could go wrong, worst first. The list is long. You feel better.'],
  },
  'overworked': {
    got: ['You have patched up everyone but yourself all year. When the last warning comes, you are too worn out to act on the signs.'],
    quiet: ['You fall asleep standing up in the airlock.', 'You write up your notes and they make no sense.'],
  },
  'iron-stomach': {
    saved: [
      { kinds: ['food', 'toxic'], text: 'Anyone else would be sick for a month on this food and water. You eat and drink what there is, and carry on.' },
      { kinds: ['heat', 'volcanic'], text: 'The fumes and the heat turn anyone else\'s stomach. You eat your lunch on the warm ground and carry on.' },
    ],
    quiet: ['You eat a ration pack that expired last year. Delicious.', 'You make tea from whatever the filters let through. It tastes of pennies. You have seconds.'],
  },
  'light-sleeper': {
    saved: [
      { kinds: ['mind', 'anomaly'], text: 'Something tries to get into your head in the night. You wake at once, put the lights on, and the presence goes.' },
      { kinds: ['dark'], text: 'In the long dark you sleep in short stretches, waking at every sound. When something creeps up to the dome, you are already awake.' },
    ],
    quiet: ['You wake at a tiny noise. It is the fridge. You lie awake anyway.', 'You sleep with one light on and one eye half open.'],
  },
  'burn-ward': {
    saved: [
      { kinds: ['heat'], text: 'You know what heat does to a body: shade, water, salt, and slow. You stop the damage before the damage starts.' },
      { kinds: ['cold', 'ice'], text: 'You know frostbite from the clinic, and the first white patch on a fingertip. You warm your hands in time, every time.' },
    ],
    quiet: ['You check your fingers and toes for frost. All twenty present.', 'You lecture the dome about sunburn.'],
  },
  'thin-skinned': {
    got: [
      { kinds: ['cold', 'ice'], text: 'Years under hospital lights left you pale and soft. Out here the cold goes straight through you, and you cannot get warm again.' },
      { kinds: ['storms'], text: 'Years under hospital lights left you pale and soft. Out here every storm goes straight through you, and leaves you weaker.' },
      { kinds: ['air', 'radiation'], text: 'Years under hospital lights left you pale and soft. Out here the glare and the thin air go straight through you, and you cannot recover.' },
    ],
    quiet: ['You wear a jumper indoors in what the dome calls summer.', 'The sun burns you through the dome window.'],
  },
  'sleepwalker': {
    got: [
      { kinds: ['lost', 'terrain'], text: 'Out of habit you answer every alarm at once, half asleep. You take a wrong turn in the dark and keep going.' },
      { kinds: ['storms'], text: 'An alarm goes in the night and you are out of the door, half asleep, into the storm without a line.' },
      { kinds: ['gravity'], text: 'Half asleep after a night alarm, you misjudge the pull of the ground and fall hard.' },
    ],
    quiet: ['You sleep in your boots, ready for a call that never comes.', 'You wake at three, sure someone needs you. It is the fridge.'],
  },
  'seasick': {
    got: [
      { kinds: ['ocean', 'water-life', 'swamp', 'ice'], text: 'The water heaves under you. Your stomach goes, and then your legs, and then your grip.' },
      { kinds: ['gravity', 'storms'], text: 'The ground pulls and the dome shakes until your stomach goes, and then your legs, and then your grip.' },
    ],
    quiet: ['The dome sways in the wind and you feel sick all afternoon.', 'You look at a puddle and have to sit down.'],
  },

  // ── Diver ──
  'strong-swimmer': {
    saved: [
      { kinds: ['ocean', 'swamp'], text: 'The water takes you, the way water does. You stop fighting the current, swim with the flow and come out alive.' },
      { kinds: ['water-life'], text: 'In the water you are faster than {thing}. You swim clear every time, and never wade where you cannot swim.' },
      { kinds: ['cold', 'ice'], text: 'It is cold enough to stop a heart. Yours has been colder. You keep moving until you are home.' },
    ],
    quiet: ['You swim laps in your head before breakfast.', 'You hold your breath in the shower and time it. Four minutes.'],
  },
  'claustrophobic': {
    got: [
      { kinds: ['rockfall', 'quake', 'buried'], text: 'The ground shifts and the space around you closes in. Your chest goes tight and your legs stop listening.' },
      { kinds: ['tenants', 'machines'], text: 'The old machine room is narrow and low. Halfway in, your chest goes tight and your legs stop listening.' },
      { kinds: ['dark', 'lost'], text: 'The world closes in until you cannot see past your own hands. You stand there, stuck, and cannot make yourself walk on.' },
    ],
    quiet: ['The dome feels smaller today. You leave the door open.', 'You sleep with your head out of the sleeping bag.'],
  },
  'cold-blooded': {
    saved: [
      { kinds: ['heat', 'volcanic', 'radiation'], text: 'Hot, bright and loud, and your heart rate barely moves. Calm kept you alive down deep, and calm keeps you alive here.' },
      { kinds: ['storms'], text: 'The storm throws the dome about like a boat in a swell. Your heart rate barely moves. You wait for the weather to pass.' },
    ],
    quiet: ['You lie in the sun on the dome step like a lizard.', 'Your heart rate is fifty. You are bored.'],
  },
  'daydreamer': {
    got: [
      { kinds: ['lost'], text: 'You drift off in your head on the walk home. When you come back to yourself, the dome is nowhere in sight.' },
      { kinds: ['mind', 'anomaly'], text: 'Half in a daydream already, you let the strangeness in without noticing. By the time you do, you cannot tell which thoughts are yours.' },
      { kinds: ['machines'], text: 'Lost in a daydream, you walk straight into the path of {thing}.' },
    ],
    quiet: ['You stare out of the window for three hours. You were in the sea.', 'You forget what you came into the airlock for.'],
  },
  'seasoned': {
    saved: ['Every diver checks twice before going in. When the warnings come, you check everything twice, and the danger finds nothing loose.'],
    quiet: ['You check your gear twice, out of habit.', 'You tell yourself an old diving story. It is still good.'],
  },
  'breath-holder': {
    saved: [{ kinds: ['toxic', 'spores', 'air'], text: 'The air turns foul. You hold your breath, walk out of the cloud, and breathe again on the other side.' }],
    quiet: ['You hold your breath for six minutes, for practice.', 'You do your breathing exercises in the dome. Very calming.'],
  },
  'pressure-trained': {
    saved: [
      { kinds: ['gravity'], text: 'The planet pushes down hard on you. Your body has been squeezed worse a hundred metres down. You keep going.' },
      { kinds: ['storms', 'terrain'], text: 'The wind and the steep ground push at you all day. You have worked against stronger currents. You keep going.' },
    ],
    quiet: ['You do push-ups in the heavy morning. Easy.', 'You pop your ears out of habit.'],
  },
  'shark-bait': {
    got: [
      { kinds: ['beasts', 'bites', 'alien'], text: 'Of everything on the planet, you are the one for {thing} to go after. You always are.' },
      { kinds: ['plants', 'forest', 'fungus'], text: 'Of everything in reach, you are the one for {thing} to grab first. Living things always go for you.' },
    ],
    quiet: ['Something follows you home again. It always does.', 'You find a bite mark on your boot. You never felt it.'],
  },
  'night-diver': {
    saved: [
      { kinds: ['dark'], text: 'It is pitch dark and full of noises. You have dived in worse black. You keep calm and find your way.' },
      { kinds: ['mind', 'anomaly'], text: 'The strangeness comes on like narcosis at depth. You know that feeling, and you know to wait for the feeling to pass.' },
    ],
    quiet: ['You switch off all the lights to see the stars better.', 'You go for a walk at midnight. It is lovely.'],
  },
  'burns-easily': {
    got: [
      { kinds: ['heat', 'radiation', 'volcanic'], text: 'The heat and the glare are too much. You burn, then you blister, then you cannot go on.' },
      { kinds: ['air'], text: 'The thin air does nothing to stop the sun. You burn, then you blister, then you cannot go on.' },
    ],
    quiet: ['You burn your nose through the dome window.', 'You put on sun cream to go to the airlock.'],
  },
  'show-off': {
    got: ['You have seen the warnings all week. You go out anyway, the way you always went one metre deeper, to see how far you can push.'],
    quiet: ['You hold your breath at the bottom of the water tank until your vision sparkles.', 'You walk a little further from the dome than yesterday, on principle.'],
  },
};
