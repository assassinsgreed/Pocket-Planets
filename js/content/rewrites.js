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
