// Fixes to lines that rounds already played have shown. A day someone may have played never
// changes, so these only apply from `rewriteFrom` on (js/generator.js, roundContent): before
// that date the original line stands. Only words change here, never weights, tags or dangers,
// so the same planets come up either way.
// { fragmentId: { field: newValue } }
export const REWRITES = {
  // A harmless twist must not promise how the year goes: it turns up on fatal years too.
  'tx-pennies': { text: 'Everything here tastes of pennies. Everything.' },
  't-nothing-happens': {
    text: 'Nothing strange happens here. Nothing at all. It is almost unsettling.',
    log: 'Nothing strange happens today. Nothing strange has happened for weeks. You keep checking.',
  },
  // The diary's first sight of the advert, not a repeat.
  's-advert': { log: 'The sky shows its advert: a smiling family and a jar of something blue. You have no idea what is in it.' },
  // "Gone off" reads oddly to most players: food goes bad.
  'qt-fast-patches': { omens: ['You step out to fetch water and come back in the dark. Your watch says ten minutes.', 'You lose three days in a fast patch. Your hair and nails have grown, and the beans have gone bad.'] },
  // A killer needs room to build: three warnings, and the hour you can never pin down.
  'q-spoiling-hour': { omens: [
    'Your breakfast goes grey in the bowl while you are looking at it.',
    'You start eating the moment a tin is open. Even so, half your dinner goes green between bites.',
    'A whole crate of beans has gone bad overnight. The tins are still sealed.',
  ] },
  'qo-walking-spouts': { escape: 'You lash everything down and sit very still. By morning the waterspout has wandered back out to sea.' },
  // The guns' story builds (one turret, then all of them, then a shot), and you get through it by
  // learning their arcs, not by being forgotten.
  'w-warship': {
    omens: ['A turret on the wreck turns to follow you to the water hole, and all the way back.', 'Now every turret on that side of the wreck swings round together whenever you cross the plain.', 'A shot cracks over the dome at dusk and takes the radio aerial clean off.'],
    escape: 'You chalk each turret\'s arc of fire on your map and crawl the long way round, below the guns. They track empty ground from then on.',
  },
  // A twist must arrive before the diary handles it.
  'tx-parcel': { log: 'A parcel turns up in the landing-site postbox, addressed to you and postmarked next year. The stamp shows a planet you have never heard of.' },
  // Hurt lines said "after last time", pointing at an injury the diary may never have shown: the old hurt says it.
  'qp-damp': { hurt: 'Your old hurt has left you weak, and you cannot drag the dome to dry ground on your own any more.' },
  'qp-gusts': { hurt: 'Your old hurt has left you weak, and the pegs come loose faster than you can hammer them in.' },
  'qm-edge': { hurt: 'Your old hurt has left you weak, and you cannot haul the dome back up the slope any more. It slides further every night.' },
  'qm-runner': { hurt: 'Your old hurt slows you down, and you cannot get off the engine\'s line fast enough.' },
  'qr-drift': { hurt: 'Your old hurt has left you weak, and you cannot turn the winch on your own any more.' },
  'qs-thinning': { hurt: 'Your old hurt slows you down, and you cannot get back to the thick of the cloud in time.' },
  'qk-spill': { hurt: 'Your old hurt slows you down, and the water is at the door before you can tie anything down.' },
  'qk-heat-tiles': { hurt: 'Your old hurt has left you weak, and the heat gets into you faster.' },
  'qh-flare': { hurt: 'Your old hurt slows you down, and the shade is a long way off.' },
  'qh-leak': { hurt: 'Your old hurt has left you weak, and every breath of the thin air costs you more.' },
  'qg-breach': { hurt: 'Your old hurt has left you weak, and you cannot climb the wall to the crack any more.' },
  'qg-lurch': { hurt: 'Your old hurt has left you stiff, and you cannot get flat fast enough when the land lurches.' },
  'qbt-wings': { hurt: 'Your old hurt has left you weak, and you cannot hold on when the wing case lifts.' },
  'qbt-turn': { hurt: 'Your old hurt slows you down, and the sun is overhead before you reach the dome.' },
  'qfl-crumble': { hurt: 'Your old hurt has left you weak, and you cannot haul the dome inland fast enough.' },
  'qfl-tilt': { hurt: 'Your old hurt has left you stiff, and you cannot get flat before the world tips.' },
  'qb-floor': { hurt: 'Your old hurt slows you down, and you cannot get to the seam before the panels open.' },
  'qb-vents': { hurt: 'Your old hurt slows you down, and the vents open faster than you can get clear.' },
  'qbr-squeeze': { hurt: 'Your old hurt slows you down, and you cannot get the dome up to high ground before the valley closes.' },
  'qbr-sneeze': { hurt: 'Your old hurt has left you weak, and you cannot hold on when the sneeze comes.' },
  'qbr-fever': { hurt: 'Your old hurt has left you weak, and the heat gets into you faster.' },
  'lp-silverfish': { hurt: 'Your old hurt has left you weak, and you cannot keep the ink ring topped up.' },
  'lr-gnawers': { hurt: 'Your old hurt has left you weak, and you fall asleep on watch. The gnawing goes on all night.' },
  'ls-calf': { hurt: 'Your old hurt has worn you out, and you cannot bang the pans all night. The calf comes in to land.' },
  'lc-magpies': { hurt: 'Your old hurt slows you down, and the birds can tell.' },
  'lh-under-floor': { hurt: 'Your old hurt has left you weak, and you need the heater on to sleep. The floor is warm again.' },
  'lg-sweeper': { hurt: 'Your old hurt slows you down, and you cannot pack up before the sweeper arrives.' },
  'lbt-rival': { hurt: 'Your old hurt has left you weak, and the next clash throws you clean across the meadow.' },
  'lfl-underfolk': { hurt: 'Your old hurt has left you weak, and you fall asleep with the lights off.' },
  'lb-mites': { hurt: 'Your old hurt has left you weak, and you cannot keep up with the scrubbing.' },
  'lbr-ticks': { hurt: 'Your old hurt has left you weak, and you cannot keep the smoky fires lit all night.' },
};

// Fixes that change a planet, not just its words: from `rewriteFrom` on only, a date nobody had
// played when they were made. Older rounds keep the content they were played with.
export const FIXES = {
  // A garden of apple trees on a tortoise's back has no place on a frozen world.
  'lx-garden-tortoises': { excludes: ['bottomless', 'frozen'] },
  // "It is day 200 again" belongs on day 200, not before.
  'tx-day-200': { at: 200 },
};

// What a surveyor's job means they would know: diary lines told differently for one class.
// Diary fields only (log, story, omens, escape, death, survive), never the card. Read only when
// a surveyor plays, so rounds before charactersFrom never see them.
// { fragmentId: { classId: { field: value } } }
export const CLASS_LINES = {
  's-advert': {
    rep: { log: 'The sky shows an old Brightwell advert: a smiling family and a jar of Blue Comfort. You sold that once, before the recall.' },
  },
  'q-recalled-dome': {
    rep: {
      omens: ['The SunnyDome\u2122 sets itself up, and you read the recall notice printed inside. You signed off that notice.', 'The dome creaks all night and one wall folds in a little. The recall notice said it would start with that wall.'],
      escape: 'You know the recall fix by heart, because you helped write it: a spare pole under every hinge. The dome creaks, but stays up.',
    },
  },
  't-auditor': {
    rep: {
      omens: ['A Brightwell auditor arrives with a clipboard. You know the type: you trained half of them.', 'The auditor has written you up for eleven violations. "Things will have to change," they say.'],
      escape: 'You quote Appendix Q back to the auditor, clause by clause. The auditor checks, finds you are right, and leaves.',
    },
  },
  'q-rust-hunger': {
    engineer: { escape: 'You grease every metal part and wrap the tools in cloth, the way they do on salt-water rigs. The rust goes hungry.' },
  },
  'q-chalk-water': {
    medic: {
      omens: ['You stub your toe and it hurts far more than it should. You press the bone, and the bone gives a little.', 'Your wrist cracks when you open a jar. You know that sound from the ward: bones going soft.'],
      escape: 'You test the sweet water and find it leaching your bones. You switch to the filtered tank, and your toe stops hurting in a fortnight.',
    },
  },
  'qo-usual-waves': {
    diver: {
      omens: ['A wave the height of a house rolls past. You count the set: seven, then a gap, then the big one.', 'A wave breaks over the dome in the night. In the morning there is a fish in your boot.'],
      escape: 'You learn the sets the way you learnt them on the reef: seven waves, a gap, then the big one. You are tied down before every big one.',
    },
  },
  'qu-white-mould': {
    botanist: {
      omens: ['You wake with white fuzz on your fingertips. You know this family of mould, and you do not like it.', 'Everything you left in a corner is white and furred: the spare blanket, the soup pan, a sock.', 'You were so tired that you slept in. The mould is up to your elbows.'],
    },
  },
  'qf-ice-gunshots': {
    planetcracker: {
      omens: ['The ice cracks all night like gunfire. You know that sound from the shelf mines: the whole sheet is moving.', 'You have not slept properly in weeks. You keep forgetting what you were doing.'],
      escape: 'You sleep in the afternoons, when the ice is quiet, the way the shelf crews do.',
    },
  },
  'qd-mirage-town': {
    explorer: { escape: 'You have walked toward towns like that before, in real deserts. You pin a note to the door: THE TOWN IS NOT THERE.' },
  },
  'q-crystal-hum': {
    scientist: {
      omens: ['You hum a tune in the shower and every crystal for miles hums the tune back. Resonance: you write down the note.', 'The crystals are still humming your tune from last week, and the hum is getting louder.'],
      escape: 'You stop humming at once and keep your voice well off the crystals\' note. It takes the crystals three days to forget the tune.',
    },
  },
};

// A world's own story, told the way a surveyor's class would live it. Only from `wondersFrom` on
// (rounds before it keep the old story), and only when that class plays: the card is unchanged.
// { worldId: { classId: [three beats] } }. Beats must hold up spread over months.
export const CLASS_STORIES = {
  'w-jungle': { botanist: [
    'You find a vine with a flower that opens only when nobody is looking. You build a hide out of a poncho and wait.',
    'You sit in the hide for two days. A bud the size of a teapot cracks open a little each time you sneeze.',
    'It opens at last: a small, plain bloom with a pattern like a musical score inside. You name it after your gran, and the species is wrong, and you do not care.',
  ] },
  'w-garden': { botanist: [
    'You kneel and look closely at the lawn. Every blade is the same species, at the same height, and not one has ever flowered.',
    'You dig up a square of turf and find no roots, only grey rock and a small label: SEEDED FROM CATALOGUE.',
    'You plant a weed from your pocket in the gap, for luck. By morning it has been politely pulled up, and a pear has been left in its place.',
  ] },
  'w-orchard': { botanist: [
    'The oldest tree in your row is grafted with forty kinds of fruit, each with a tiny brass tag.',
    'The tags are dated, one a year, going back further than anyone has been alive. The last has no fruit on it yet.',
    'You graft a twig from your own lunch onto the old tree, and tag it in careful letters. Nobody picks it, and it ripens slowly into something that is nearly an apple.',
  ] },
  'w-crystal-spires': {
    scientist: [
      'You tune your instruments to the sunrise chord and find the spires are not ringing at random. They are sorted in fifths.',
      'You log the chords for months. The pattern repeats on a long cycle, and it is not geology. It is a very slow scale.',
      'You hum the missing note at sunrise. The spires finish the scale, and every instrument you own reads zero, politely, for the first time.',
    ],
    planetcracker: [
      'You size up the flat spire for a clean cut. It would drop in a single piece, and ring all the way down.',
      'You lay the charges, and then, for some reason, do not light them. You keep listening to the hairline crack hum.',
      'You pack the charges away and fill the crack with a tube of resin instead. Sunrise rings true, and you tell nobody you went soft.',
    ],
  },
  'w-ink-ocean': { scientist: [
    'You take a sample of the ink and find it is not ink. It is a fine sediment of tiny written words.',
    'Under the microscope every word is a tide, in order, going back further than the planet has had a sun.',
    'You read the last slide: tomorrow\'s tide, and a note in the margin, in microscopic writing: SEE YOU THERE.',
  ] },
  'w-signal-mesas': { scientist: [
    'You decode the nine-flash sequence with a notebook and a great deal of tea. It is not a message. It is a checksum.',
    'You work out what it is a checksum of, and the answer is you. Every mirror is counting the one thing that is new.',
    'You send the sum back with a shaving mirror and your own name for the check. The mesas sign off with a small, formal wink, like a neighbour.',
  ] },
  'w-volcano-field': { planetcracker: [
    'You walk the ridge with your charges and find a vent that is the right size, the right depth, and exactly where you would put it. Somebody has been here first.',
    'The marks round the vent are old drill marks, laid out like yours but with a lighter touch. You feel judged.',
    'You sign the blast plan under theirs, with your name and the date. The vent goes off on time, and the next volcano along seems to nod.',
  ] },
  'w-red-desert': { explorer: [
    'You follow the blue pebble\'s footprints with a map you draw as you go, the first map of the dust that is not a guess.',
    'The map grows to eleven sheets. Every landmark you name is gone by morning, and renamed in a neater hand.',
    'You draw your last sheet, fold it, and leave it with the blue sock. By morning it is gone, and a much improved copy is under the door.',
  ] },
  'w-rust-canyons': { explorer: [
    'You rope down the nearest canyon to see how deep it goes. Halfway down you pass a cloud, and it is raining inside.',
    'At the bottom you find a dry stream bed and a line of cairns going up it. Somebody has been through, and every cairn points out.',
    'You add a cairn of your own, pointing the way you came. When the rain climbs the walls, every cairn stays dry.',
  ] },
  'w-brightwell-estate': { rep: [
    'You inspect the lawn. It is green paint, and the paint has a product code you know. You signed off on the colour.',
    'You find the sales office: a hut with a brochure rack and a sign that says BACK IN FIVE. It has been five minutes for forty years.',
    'You put your own sign on the hut: OPEN. ASK FOR THE REP. Nobody comes, and you sit there with a cup of tea, feeling, for once, at work.',
  ] },
  'w-chair-works': { rep: [
    'At the end of the main line you find a showroom, with the chair on a plinth and a laminated price. You used to sell this chair.',
    'A new chair comes off the line every minute. You start a tally, and give up at the millions, and keep the tally anyway.',
    'You sit in the display chair and fill in the feedback form, honestly. A single chair on the line comes out with a better back.',
  ] },
  'w-foundry': { engineer: [
    'You find the controls for a lava channel: a lever, a gauge, and a plate that says DO NOT TOUCH. You touch.',
    'The gauge climbs. Down the line a bell mould fills and cools, and you learn the casting schedule by heart.',
    'The new bell comes off the mould and you strike it with a spanner. It is flat, in tune with nothing, and you are very proud.',
  ] },
  'w-mending-ruins': { engineer: [
    'You sit up one night to watch the ruins rebuild. Every stone lifts into place at its own pace, like a slow dance.',
    'You find the one stone that never moves. It has a fixing bolt, and a maker\'s mark you know from a hardware shop.',
    'You tighten the bolt once, with a spanner. The wall stands a hair straighter by morning, and you cannot say if the ruins did it for you.',
  ] },
  'w-lava-lattice': { engineer: [
    'You listen to the crust with a stethoscope. The plates tick as they cool, in a pattern like a bad engine.',
    'You find the loose plate: a hex that rocks on its seat, with a rattle that makes your teeth buzz.',
    'You wedge it with a folded map. The ticking steadies, and you sleep twelve hours on the best-fitted floor you have ever had.',
  ] },
  'w-swamp': { medic: [
    'A patient arrives at the dome door at dawn: a heron, limping, with a fish hook through one foot. You have no training for this.',
    'You treat the heron on the kitchen table with tweezers and a great deal of reassurance. It watches you the whole time, with one eye.',
    'It limps off on the third day. Soon a row of herons waits on the roof, each with a small complaint.',
  ] },
  'w-glacier': { medic: [
    'You find a camp in the ice with a sealed first-aid kit, labelled with a name, a blood type and the date.',
    'The kit has been restocked every year by someone who never signs it. The last item is a note: SPARE A MINUTE? YOUR TURN.',
    'You restock the kit and add a blanket of your own. When you next look, a cup of something hot sits by the door, still warm.',
  ] },
  'w-coral': { diver: [
    'You dive the reef and find an air tank grown into the coral, with a regulator still in the valve.',
    'The coral has grown a neat set of fingers round the tank, as if it were holding it for someone.',
    'You clip your own tank into the empty hand for a moment, then take it back. The coral lets you, politely, and hands you a bubble to take home.',
  ] },
  'w-floorless-sea': { diver: [
    'You lower yourself on a line to see how far down it goes. At sixty metres the water goes quiet, and something below goes quiet with it.',
    'At a hundred the line goes slack. Something has taken the end, gently, and is holding it up.',
    'A hand you never see lifts you to the surface. You wake in the dome with seawater in your boots and a pearl the size of a cricket ball in your pocket.',
  ] },
};
