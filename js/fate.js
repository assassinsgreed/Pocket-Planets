// Decides whether a year on a planet ends well, and writes the diary of that year.
// Pure and deterministic given rng.
import { fillTemplate } from './text.js';

const DEFAULT_WINDOW = { lethal: [1, 30], harsh: [60, 300] };
const GENERIC_SURVIVE = [
  'you mark the anniversary by talking to a rock you have named Gerald.',
  'you are thinner, stranger, and very much alive.',
  'the company sends a form asking you to rate your stay.',
  'you have stopped flinching at the noises. Mostly.',
  'the shuttle comes back. The pilot checks your name on the list twice.',
  'the year is up. You pack slowly, and leave the dome tidier than you found it.',
  'PIP sends a heart emoji and a certificate. Your name is spelled wrong on both.',
  'the data mast goes quiet. Somewhere, someone stops counting.',
  'you are still here. You were not entirely sure you would be.',
  'Brightwell offers you a second year at a "loyalty discount". You laugh for quite a long time.',
];
// Quiet days, for when a planet has little else to say. `by`: the latest day the line
// still makes sense on; `excludes`: planet tags it would contradict.
const DRY_LAND = ['ocean', 'gas', 'skyworld'];
// Hills and rocks: not on worlds without dry land, nor on shaped worlds (paper, a cube, a ring).
const ROCKY = [...DRY_LAND, 'abstract'];
// Day 1. `on`: only on planets with one of these tags, and preferred there, so the
// landing often says something about where you are; `excludes` as for quiet days.
const ARRIVALS = [
  { text: 'The Brightwell shuttle drops you on {name}, wishes you luck, and leaves very quickly.' },
  { text: 'You land on {name}. The pilot does not turn the engines off.' },
  { text: 'Touchdown on {name}. A recorded voice welcomes you to your new forever(ish) home.' },
  { text: 'You step off the shuttle onto {name}. Your welcome pack contains a torch and a brochure.', excludes: DRY_LAND },
  { text: 'The shuttle leaves you on {name} with a crate of supplies and a cheerful wave.' },
  { text: 'The SunnyDome™ unfolds itself in three minutes and fifty seconds. It plays a little fanfare. You are on {name}.' },
  { text: 'You arrive on {name} with ninety days of NutriLoaf™ and a laminated card that says "You\'ve got this!"' },
  { text: 'Day one on {name}. You sign the receipt for the planet. The pilot keeps the pen.' },
  { text: 'The landing on {name} is described by the pilot as "mostly on purpose".' },
  { text: 'PIP pings from orbit: "Welcome to {name}! I gave it extra stars for you." The shuttle is already gone.' },
  { text: 'You reach {name}. Someone has crossed out the previous surveyor\'s name on your contract and written yours.' },
  { text: 'The pilot asks you to sign a form confirming you arrived on {name} alive. You sign it. They seem surprised.' },
  { text: 'The shuttle hatch opens on {name}. The pilot reminds you about Clause 14, then closes it again.' },
  { text: 'You are the only passenger for {name}. The others look at you the way people look at a goldfish at a fair.' },
  { text: 'The data mast switches on as you land on {name}. Somewhere, someone starts counting your heartbeats.' },
  { text: 'You land on {name} just after sunrise. The pilot calls it "a lovely day for it" and does not say for what.' },
  { text: 'The shuttle\'s autopilot sets you down on {name}, says "Enjoy your stay!", and plays the jingle twice.' },
  { text: 'You wake up on {name} in a SunnyDome™ you do not remember unpacking. The shuttle has left a note.' },
  { text: 'You arrive on {name} with one suitcase, one year, and a phrasebook for a language nobody here speaks.' },

  { on: ['ocean'], text: 'The shuttle lowers your floating dome onto {name}\'s sea and leaves. The horizon is water in every direction.' },
  { on: ['ocean', 'islands'], excludes: ['gas'], text: 'You splash down on {name}. The dome bobs, rights itself, and stays up. So far, so good.' },
  { on: ['islands'], excludes: ['gas'], text: 'The pilot picks the biggest island on {name} for you. It is about the size of a tennis court.' },
  { on: ['gas'], text: 'There is no ground on {name}. The shuttle hooks your dome to a floating reef and wishes you luck.' },
  { on: ['frozen', 'ice', 'snow'], excludes: ['hot', 'scorching', 'lava'], text: 'You land on {name}. Your breath freezes before it finishes leaving your mouth.' },
  { on: ['frozen', 'ice', 'snow'], excludes: ['hot', 'scorching', 'lava'], text: 'The shuttle sets down on {name} and is already de-icing for the trip home before you are out.' },
  { on: ['hot', 'scorching', 'heat', 'lava'], excludes: ['frozen', 'ice', 'snow', 'cold'], text: 'The hatch opens on {name} and the heat walks in before you can walk out.' },
  { on: ['scorching', 'lava', 'volcanic'], text: 'The pilot lands on {name} with the soles of their boots lifted off the floor. You are told this is normal.' },
  { on: ['desert', 'sand', 'salt'], text: 'You land on {name}. The shuttle\'s footprints are gone by the time it takes off.' },
  { on: ['forest', 'jungle', 'plants', 'garden'], text: 'The shuttle lands in a clearing on {name}. By evening, the clearing is smaller.' },
  { on: ['swamp'], text: 'You step off the shuttle onto {name} and sink to the knee. The pilot says the dome floats. Mostly.' },
  { on: ['fungal'], text: 'You land on {name}. A cloud of spores rises to see who it is, then settles down again.' },
  { on: ['crystal', 'mirror'], text: 'Touchdown on {name}. The light bounces off everything, so you land wearing sunglasses.' },
  { on: ['storms'], text: 'The shuttle reaches {name} between two storms. The pilot drops you off without fully landing.' },
  { on: ['tidally-locked'], text: 'You land on {name} where day meets night. Your left side is warm. Your right side is not.' },
  { on: ['bones'], text: 'You land on {name}. Something crunches under the landing gear. The pilot says not to look.' },
  { on: ['tenants'], text: 'The shuttle lands on {name} beside a stone plaque. The pilot will not read it and will not land closer.' },
  { on: ['brightwell', 'outpost'], text: 'You land on {name} at a Brightwell outpost. Your name is already on a door. So is someone else\'s, crossed out.' },
  { on: ['caves', 'hollow'], text: 'The shuttle lands at the mouth of {name}\'s biggest cave. You can hear it breathing. Probably wind.' },
  { on: ['organic'], text: 'You land on {name}. The ground is warm and gives a little under your feet, like a mattress. Or a stomach.' },
  { on: ['canyons'], text: 'The pilot threads the shuttle down a canyon on {name} and leaves by the same route, much faster.' },
  { on: ['reef'], text: 'You land on {name}\'s reef. The coral leans toward the shuttle, curious, then leans away.' },
  // Abstract worlds (from newFrom on).
  { on: ['paper'], fresh: true, text: 'The shuttle sets you down on {name} very gently. The pilot does not want to crease it.' },
  { on: ['mobius'], fresh: true, text: 'You land on {name}. The pilot says to keep to this side, then remembers there is only one.' },
  { on: ['railway'], fresh: true, text: 'The shuttle drops you at a station on {name}. A sign says MIND THE GAP. The gap is space.' },
  { on: ['skyworld'], fresh: true, text: 'There is no ground on {name}. The shuttle lowers your dome onto a cloud, which holds. Just.' },
  { on: ['cube'], fresh: true, text: 'You land in the middle of one face of {name}. Everything is very flat, and very square.' },
  { on: ['furniture'], fresh: true, text: 'The shuttle lands in a clearing in the chair forest on {name}. You are offered a seat at once.' },
  { on: ['quilt'], fresh: true, text: 'You land on {name} in the middle of a yellow patch, between two green ones, right on a seam.' },
  { on: ['pond'], fresh: true, text: 'The shuttle touches down on {name} with a splash, and the rings it leaves will be there forever.' },
  { on: ['stairs'], fresh: true, text: 'The pilot drops you on a landing halfway up a hill on {name}. Up or down is up to you.' },
  { on: ['wax'], fresh: true, text: 'You land on {name} at dusk, as the wick-trees are lighting up. The shuttle\'s feet sink a little.' },
  { on: ['hulk'], fresh: true, text: 'The shuttle docks at a bay on {name} that is still, technically, open. A recorded voice asks you to mind the debris.' },
  { on: ['topiary'], fresh: true, text: 'You land on {name} on a gravel path. A small sign says KEEP OFF THE GRASS, and the grass has a very smug look.' },
  { on: ['compass'], fresh: true, text: 'The pilot lands you on {name} by sight alone, tutting at the dials. Every one of them is pointing somewhere different.' },
  { on: ['carcass'], fresh: true, text: 'The shuttle sets down between two great ribs on {name}. The pilot does not look up at them, and does not turn the engines off.' },
  { on: ['cheese'], fresh: true, text: 'You land on {name}. The pilot says the ground is "firm, in places", and does not say which.' },
  { on: ['flesh'], fresh: true, text: 'The shuttle lands on {name}, and the ground gives a little and then, quite distinctly, settles down around the landing gear.' },
  { on: ['puzzle'], fresh: true, text: 'The shuttle sets you down on {name} on one small coloured square, and flies off before the next turn.' },
  { on: ['shell'], fresh: true, text: 'The shuttle flies in through the broken side of {name} and sets you down in the warm, inside.' },
];
// Chance a landing uses a line made for this planet, when one fits.
const LOCAL_ARRIVAL = 0.6;
// `here`: the tags a landing can be about (the world's and the sky's), so one quirk or
// the twist does not set the scene for the whole planet.
function pickArrival(tags, here, rng, legacy = false) {
  const fits = a => !(a.excludes || []).some(t => tags.includes(t)) && !(legacy && a.fresh) && (!a.requiresAny || a.requiresAny.some(t => tags.includes(t)));
  const local = ARRIVALS.filter(a => a.on && a.on.some(t => here.includes(t)) && fits(a));
  const generic = ARRIVALS.filter(a => !a.on && fits(a));
  return (local.length && rng.next() < LOCAL_ARRIVAL ? rng.pick(local) : rng.pick(generic)).text;
}
export const GENERIC_LOG = [
  { text: 'The SunnyDome™ finishes setting itself up. It is slightly crooked, but it is yours.', by: 30 },
  { text: 'You start a diary. This is it.', by: 6 },
  { text: 'You run out of coffee. The mood in the dome changes.', from: 40 },
  { text: 'You name the nearest hill. The hill does not respond.', excludes: ROCKY },
  { text: 'A supply drone arrives with forty tins of beans and a motivational poster.' },
  { text: 'You try to call home. The signal takes eleven minutes each way, so you mostly talk to yourself.' },
  { text: 'You grow a tomato. It is small and lopsided, and you are very proud of it.', from: 30 },
  { text: 'You catch yourself humming the Brightwell jingle and have to sit down for a while.' },
  { text: 'A quiet day. You repair a seal, eat some beans, and watch the sky.' },
  { text: 'You realise you have not spoken out loud in a week, and say hello to the dome.', from: 20 },
  { text: 'The water recycler makes a new noise. You decide not to think about it.' },
  { text: 'You find a rock that looks a bit like your aunt. You keep it.', excludes: ROCKY },
  { text: 'Brightwell sends a survey: "How likely are you to recommend this planet to a friend?"' },
  { text: 'You walk further from the dome than ever before, then hurry back before dark.', excludes: DRY_LAND },
  { text: 'You read the NutriLoaf™ ingredients for the fourth time. Ingredient seven is still just "loaf".' },
  { text: 'You have started giving each slice of NutriLoaf™ a score out of ten. None has passed four.', from: 20, by: 89 },
  { text: 'The NutriLoaf™ runs out. You eat the emergency beans and pretend they are a celebration.', from: 90 },
  { text: 'The SunnyDome™ plays its fanfare again at 3 a.m. for no reason. You do not get back to sleep.' },
  { text: 'You find the SunnyDome™ manual. Page one says "Do not read the manual."' },
  { text: 'PIP calls to ask how you are. You tell it the truth. It sends a heart emoji.' },
  { text: 'You give the data mast a name. It is Kevin. Kevin hears your heartbeat every hour, so you feel close.' },
  { text: 'You reread Clause 14 of your contract by torchlight, then put it at the bottom of a drawer.' },
  { text: 'You hold a birthday party. You are the guest of honour, the band, and the clean-up crew.', from: 30 },
  { text: 'You win a game of cards against yourself. You suspect cheating.' },
  { text: 'You cut your own hair. It is not a success, but there is nobody to see it.', from: 45 },
  { text: 'A message from home arrives, four months old. Everyone is fine. The cat sends its regards.', from: 120 },
  { text: 'You draw a calendar on the dome wall and cross off a day. It looks like a lot of days.', by: 60 },
  { text: 'You cross off another day on the wall calendar. There are more crosses than blanks now.', from: 190 },
  { text: 'You catch a cold, which is impressive given there is nobody to catch it from.' },
  { text: 'You fix the radio with a spoon. You are not sure how, and you are not going to touch it again.' },
  { text: 'A supply drone drops off a parcel addressed to someone else. You eat their biscuits.' },
  { text: 'You do some exercises from the welcome pack. Exercise four is "Running Away (Practice)".' },
  { text: 'You start talking to your boots. They are good listeners, and they have seen everything you have.' },
  { text: 'You wake up convinced someone knocked on the dome. Nobody did. You check anyway.' },
  { text: 'You realise you have stopped noticing the smell of the dome. You decide that is a good sign.', from: 25 },
  { text: 'Brightwell emails a newsletter. This month\'s surveyor of the month is listed as "missing".' },
  // Added from newFrom on.
  { fresh: true, text: 'You teach yourself to juggle with three tins of beans. You can do two.' },
  { fresh: true, text: 'You write a postcard home and realise there is no post. You put it on the shelf with the others.', from: 40 },
  { fresh: true, text: 'You find a sock you lost on the first day. It is in the kettle. You do not know how.' },
  { fresh: true, text: 'PIP sends a quiz: "Which planet are you?" You get your own planet. You are oddly pleased.' },
  { fresh: true, text: 'You rearrange the furniture in the dome. There are only two pieces, but it feels like a new place.' },
  { fresh: true, text: 'You spend a day doing absolutely nothing, on purpose, and it is wonderful.' },
  { fresh: true, text: 'You find a typo in the SunnyDome™ manual and write to Brightwell about it. They reply: "Noted."' },
  { fresh: true, text: 'You realise you have started narrating your day out loud, like a nature documentary.', from: 60 },
  { fresh: true, text: 'You hold a small ceremony for the last of the good biscuits.', from: 100 },
  { fresh: true, text: 'You draw a portrait of yourself from memory. It is not a good likeness, but it is a good drawing.' },
];
// Generic lines say nothing about the planet, so a diary carries only a few of them.
export const MAX_GENERIC = 2;

const neutralised = (f, tags) => (f.counters || []).some(t => tags.includes(t));
// A danger made worse by another fact on the planet: `aggravates` maps a tag to the diary
// line that says how. Only another fragment's tags count, so a danger never feeds itself.
export function aggravation(f, fragments) {
  if (!f.aggravates) return null;
  for (const [tag, line] of Object.entries(f.aggravates)) {
    const by = fragments.find(g => g !== f && (g.tags || []).includes(tag));
    if (by) return { tag, line, by };
  }
  return null;
}
// Either-way creatures (`bond`). The other facts on the pick card decide whether one becomes
// a friend (its `friend` fields join it, and its tags counter dangers like any ally's) or a
// foe (its `foe` fields: a harsh danger). Every other fact on the planet counts +1 for each
// liked tag it carries and -1 for each disliked one, so two sources of food sway it more than
// one. The twist is hidden until you land, so it never tips a bond. `won`/`lost`: the liked
// and disliked tags present, the most common first.
export function bondLean(f, fragments, twistId = null) {
  const count = new Map();
  for (const g of fragments) if (g !== f && g.id !== twistId) for (const t of g.tags || []) count.set(t, (count.get(t) || 0) + 1);
  const present = ts => ts.filter(t => count.has(t)).sort((a, b) => count.get(b) - count.get(a));
  const won = present(f.bond.likes), lost = present(f.bond.dislikes);
  const sum = ts => ts.reduce((n, t) => n + count.get(t), 0);
  return { score: sum(won) - sum(lost), won, lost };
}
/**
 * Swaps each bond fragment for its friend or foe version (same id, with `bonded` saying how
 * it went). A tie is a coin flip on `rng`; with no rng (PIP, assessFate) a tie is a foe.
 * @returns {{fragments: object[], bonds: {creature: string, way: 'friend'|'foe', by: string|null}[]}}
 */
export function resolveBonds(fragments, rng = null, twistId = null) {
  const bonds = [];
  const out = fragments.map(f => {
    if (!f.bond) return f;
    const { score, won, lost } = bondLean(f, fragments, twistId);
    const way = score > 0 ? 'friend' : score < 0 ? 'foe' : rng && rng.chance(0.5) ? 'friend' : 'foe';
    const tag = score > 0 ? won[0] : score < 0 ? lost[0] : null;
    const by = tag ? fragments.find(g => g !== f && g.id !== twistId && (g.tags || []).includes(tag)).id : null;
    const { bond, ...base } = f;
    const side = bond[way];
    const turn = tag ? bond[way === 'friend' ? 'won' : 'lost'][tag] : bond.tie[way === 'friend' ? 'won' : 'lost'];
    bonds.push({ creature: f.id, way, by });
    return { ...base, ...side, tags: [...new Set([...(base.tags || []), ...(side.tags || [])])], meet: bond.meet, bonded: { way, tag, by, turn } };
  });
  return { fragments: out, bonds };
}
const allTags = (tags, fragments) => [...new Set([...tags, ...fragments.flatMap(f => f.tags || [])])];

const windowOf = f => f.window || DEFAULT_WINDOW[f.danger] || [1, 365];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// Lowercases a sentence's first letter for "Day N: ...", leaving names alone.
const uncap = s => /^(Brightwell|PIP|SunnyDome|NutriLoaf|[A-Z]{2})/.test(s) || !/^[A-Z][a-z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);

// The dangers that decide a year: a twist that saves or dooms outright, then uncountered
// lethal (or aggravated harsh) and harsh fragments in the order they strike. No
// randomness, so PIP can use it too.
// With a surveyor, their traits sort the harsh dangers further (matched on each danger's
// `kind`): one a trait exposes them to is `exposed` (a real risk, even when countered; an
// uncountered one still counts as harsh, so two of them still kill); one a trait guards
// against, uncountered, is `guarded` (a small risk) and no longer harsh or lethal. Expose
// beats guard, and guard beats aggravation. Lethal dangers and twists are never touched.
const matches = (kinds, f) => (kinds || []).some(k => (f.kind || []).includes(k));
const traitFor = (surveyor, key, f) => (surveyor ? surveyor.traits.find(t => matches(t[key], f)) || null : null);
function threats(fragments, tags, surveyor = null) {
  const byStart = (a, b) => windowOf(a)[0] - windowOf(b)[0];
  // An aggravated harsh danger is as deadly as a lethal one.
  const worse = f => f.danger === 'harsh' && aggravation(f, fragments);
  const exposedBy = new Map(), guardedBy = new Map();
  for (const f of fragments) if (f.danger === 'harsh') {
    const ex = traitFor(surveyor, 'exposes', f), gu = !ex && !neutralised(f, tags) && traitFor(surveyor, 'guards', f);
    if (ex) exposedBy.set(f, ex);
    else if (gu) guardedBy.set(f, gu);
  }
  return {
    saver: fragments.find(f => f.saves) || null,
    doomer: fragments.find(f => f.dooms) || null,
    lethal: fragments.filter(f => (f.danger === 'lethal' || worse(f)) && !neutralised(f, tags) && !guardedBy.has(f)).sort(byStart),
    harsh: fragments.filter(f => f.danger === 'harsh' && !worse(f) && !neutralised(f, tags) && !guardedBy.has(f)).sort(byStart),
    // Countered dangers a trait still exposes you to, and dangers a trait guards you from.
    exposed: fragments.filter(f => exposedBy.has(f) && neutralised(f, tags)).sort(byStart),
    guarded: fragments.filter(f => guardedBy.has(f)).sort(byStart),
    exposedBy, guardedBy,
  };
}

/**
 * How a year on these fragments looks without rolling any dice: 'safe', 'risky' (one
 * uncountered harsh danger, survived unless the risk roll goes against you) or 'deadly'.
 */
export function assessFate(fragments, tags, twistId = null) {
  const { fragments: frs } = resolveBonds(fragments, null, twistId);
  const t = threats(frs, allTags(tags, frs));
  if (t.saver) return 'safe';
  if (t.doomer || t.lethal.length || t.harsh.length >= 2) return 'deadly';
  return t.harsh.length ? 'risky' : 'safe';
}

/**
 * @param {object[]} fragments fragment records in reveal order
 * @param {string[]} tags all tags on the planet
 * @param {object} rng seeded rng
 * @param {object} [ctx] template context (e.g. { name, stars })
 * @param {{harshRisk?: number, twistId?: string, hiddenIds?: string[], surveyor?: object, risks?: object, forceLuck?: string}} [opts]
 *   harshRisk: chance that a lone uncountered harsh fragment still kills; twistId: the planet's twist,
 *   whose diary line always appears; hiddenIds: harmless facts left off the pick card, which the diary
 *   reveals first; surveyor: `{ traits: [{ id, guards?, exposes?, risk? }] }`, whose traits change how
 *   harsh dangers go (see threats); risks: `{ guarded, exposed, min, max }`, the chances traits use;
 *   forceLuck: 'lucky' | 'unlucky', to set how the risk roll went (the round check, js/generator.js)
 * @returns {{survived: boolean, day: number, line: string, causeId: string|null,
 *   log: {day: number, text: string, tone: string}[],
 *   explain: {killedBy: string|null, worsened: {danger: string, by: string}[], saved: {danger: string, by: string|null}[], luck: 'lucky'|'unlucky'|null,
 *   bonds: {creature: string, way: 'friend'|'foe', by: string|null}[]}}}
 *   With a surveyor, also `odds`: `{ chance, danger }`, the death chance the risk roll was against
 *   (null when the year was certain), and, when any did, `explain.traits`: `{ id, effect, danger }` for each trait
 *   that mattered (guard: saw a danger off; expose: raised one against you; risk: decided the roll).
 */
export function evaluateFate(fragments, tags, rng, ctx = {}, opts = {}) {
  // Bonds resolve on their own rng, so planets without one keep the fate they had.
  const { fragments: frs, bonds } = resolveBonds(fragments, rng.fork('bond'), opts.twistId);
  const t = allTags(tags, frs);
  const outcome = decide(frs, t, rng, ctx, opts);
  if (bonds.length) outcome.explain.bonds = bonds;
  outcome.log = buildLog(frs, t, outcome, rng.fork('log'), ctx, opts.twistId, opts.hiddenIds || [], !!opts.legacy, !!opts.tidy);
  if (opts.surveyor) traitLines(outcome, opts.surveyor, rng.fork('trait'), ctx, frs);
  for (const e of outcome.log) { delete e.generic; delete e.src; }
  delete outcome.endText;
  delete outcome.endFragment;
  delete outcome.endAlly;
  return outcome;
}

// The fragments that provide a countered danger's counter tag, best first: one that steps
// in on the page (`rescue`) and is shown on the pick card, then any shown, then any rescuer.
function counterSources(f, fragments, hidden) {
  const gives = fragments.filter(g => g !== f && (g.tags || []).some(t => (f.counters || []).includes(t)));
  const rank = g => (hidden.includes(g.id) ? 2 : 0) + (g.rescue ? 0 : 1);
  return gives.slice().sort((a, b) => rank(a) - rank(b));
}
// The one credited with a save; null when no fragment has the tag.
function counterSource(f, fragments, hidden) {
  return (counterSources(f, fragments, hidden)[0] || { id: null }).id;
}
// The ally that steps in against a countered danger on the page, or null.
function allyOf(f, fragments, tags, hidden) {
  if (!f.danger || !neutralised(f, tags)) return null;
  return counterSources(f, fragments, hidden).find(g => g.rescue) || null;
}

// The chances surveyor traits use, as in js/content/index.js (which passes its own).
export const DEFAULT_RISKS = { guarded: 0.08, exposed: 0.5, min: 0.05, max: 0.6 };

function decide(fragments, tags, rng, ctx, { harshRisk = 0, twistId = null, hiddenIds = [], surveyor = null, risks = DEFAULT_RISKS, forceLuck = null } = {}) {
  const fill = (text, f) => fillTemplate(text, rng, ctx, f);
  // Why the year went the way it did, in fragment ids. Bookkeeping only: it draws no
  // random numbers, so the outcome is the same with or without it.
  const { saver, doomer, lethal, harsh, exposed, guarded, exposedBy, guardedBy } = threats(fragments, tags, surveyor);
  const hidden = [twistId, ...hiddenIds];
  const explain = {
    killedBy: null,
    worsened: lethal.filter(f => f.danger === 'harsh').map(f => ({ danger: f.id, by: aggravation(f, fragments).by.id })),
    saved: fragments.filter(f => f.danger && neutralised(f, tags)).map(f => ({ danger: f.id, by: counterSource(f, fragments, hidden) })),
    luck: null,
  };
  const die = f => {
    const [a, b] = windowOf(f);
    const day = rng.int(a, b);
    const text = fill(f.death || 'it did not go well.', f);
    explain.killedBy = f.id;
    return { survived: false, day, line: `Day ${day}: ${text}`, causeId: f.id, endText: text, explain };
  };
  // endFragment: the fragment whose survive line closes the year, so the diary can set it up.
  const live = (text, f = null) => ({ survived: true, day: 365, line: `Day 365: ${text}`, causeId: null, endText: text, endFragment: f, explain });

  // With a surveyor: the year's odds, and which traits mattered.
  const odds = { value: null };
  const traitNotes = [];
  const note = (t, effect, f) => { if (!traitNotes.some(n => n.id === t.id && n.effect === effect)) traitNotes.push({ id: t.id, effect, danger: f ? f.id : null }); };
  const finish = out => {
    if (surveyor) { out.odds = odds.value; if (traitNotes.length) out.explain.traits = traitNotes; }
    return out;
  };
  // A trait that raised a danger against you is said, whatever came of it.
  if (surveyor) for (const [f, t] of exposedBy) if (exposed.includes(f) || harsh.includes(f)) { explain.worsened.push({ danger: f.id, by: `trait:${t.id}` }); note(t, 'expose', f); }

  if (saver) {
    for (const f of [doomer, ...lethal, ...harsh, ...exposed, ...guarded]) if (f && f !== saver) explain.saved.push({ danger: f.id, by: saver.id });
    return finish(live(fill(saver.survive || rng.pick(GENERIC_SURVIVE), saver), saver.survive ? saver : null));
  }
  if (doomer) return finish(die(doomer));

  if (lethal.length) return finish(die(lethal[0]));
  if (harsh.length >= 2) {
    // Two harsh dangers: the later one kills, and the others wore you down for it.
    explain.worsened.push(...harsh.filter(f => f !== harsh[1]).map(f => ({ danger: harsh[1].id, by: f.id })));
    return finish(die(harsh[1]));
  }
  const riskRoll = rng.next();
  if (!surveyor) {
    if (harsh.length === 1 && riskRoll < harshRisk) { explain.luck = 'unlucky'; return die(harsh[0]); }
    if (harsh.length === 1 && harshRisk > 0) explain.luck = 'lucky';
  } else {
    // The risky dangers: the one harsh danger left, every countered one a trait exposes you
    // to, and every one a trait guards you from. The highest chance is the year's, scaled by
    // the traits' `risk` and kept within [min, max] whenever a trait touched it.
    const risky = [
      ...harsh.map(f => [f, exposedBy.has(f) ? risks.exposed : harshRisk]),
      ...exposed.map(f => [f, risks.exposed]),
      ...guarded.map(f => [f, risks.guarded]),
    ];
    if (risky.length) {
      const [top, raw] = risky.reduce((best, x) => (x[1] > best[1] ? x : best));
      const scalers = surveyor.traits.filter(t => typeof t.risk === 'number');
      const mult = scalers.reduce((m, t) => m * t.risk, 1);
      const touched = exposed.length || guarded.length || harsh.some(f => exposedBy.has(f));
      const clamp = c => Math.min(risks.max, Math.max(risks.min, c));
      const chanceOf = m => (touched || m !== 1 ? clamp(raw * m) : raw);
      const chance = raw > 0 ? chanceOf(mult) : 0;
      odds.value = { chance, danger: top.id };
      const dies = forceLuck ? forceLuck === 'unlucky' : riskRoll < chance;
      // A careful or reckless streak is credited when it decided the roll.
      if (!forceLuck && scalers.length && dies !== (riskRoll < (raw > 0 ? chanceOf(1) : 0))) for (const t of scalers) note(t, 'risk', top);
      if (forceLuck) explain.forced = forceLuck;
      if (dies) { explain.luck = 'unlucky'; return finish(die(top)); }
      if (chance > 0) explain.luck = 'lucky';
      for (const f of guarded) { const t = guardedBy.get(f); explain.saved.push({ danger: f.id, by: `trait:${t.id}` }); note(t, 'guard', f); }
    }
  }

  // A countered danger closes the year on the ally that saw it off, when that ally has a line.
  const ally = f => allyOf(f, fragments, tags, hidden);
  const candidates = [
    ...harsh.filter(f => f.survive),
    ...guarded.filter(f => f.survive),
    ...fragments.filter(f => f.danger && neutralised(f, tags) && (f.survive || (ally(f) && ally(f).survive))),
    ...fragments.filter(f => !f.danger && f.survive),
  ];
  const chosen = candidates[0];
  if (!chosen) return finish(live(rng.pick(GENERIC_SURVIVE)));
  const by = neutralised(chosen, tags) ? ally(chosen) : null;
  const out = live(by && by.survive ? fill(by.survive, by) : fill(chosen.survive, chosen), chosen);
  out.endAlly = by;
  return finish(out);
}

/**
 * The year as a short diary: an arrival, quiet days, warning signs, close calls,
 * and the final entry. Days strictly increase and the last entry is the fate's day.
 */
// The most entries a diary holds, landing and last day included.
const MAX_ENTRIES = 9;

// tidy: from rewriteFrom on (js/generator.js), a lived year tells one other danger at most too,
// and a twist with `at` is told on that day (or not at all, if the year ends first).
// What a diary entry is about: the id of the fragment its line came from, for the UI (the
// diary's planet reacts to it, js/ui/mood.js). Not enumerable, so JSON (the pinned legacy
// hashes, album snapshots) never sees it, and nothing in the fate reads it.
const tagAbout = (e, id) => { if (id) Object.defineProperty(e, 'about', { value: id, enumerable: false, configurable: true, writable: true }); return e; };

function buildLog(fragments, tags, outcome, rng, ctx, twistId, hiddenIds, legacy = false, tidy = false) {
  const fill = (text, f) => fillTemplate(text, rng, ctx, f || {});
  const end = outcome.day;
  const used = new Set([1, end]);
  const entries = [{ day: 1, text: fill(pickArrival(tags, fragments.slice(0, 2).flatMap(f => f.tags || []), rng.fork('arrival'), legacy)), tone: 'calm' }];
  if (fragments[0]) tagAbout(entries[0], fragments[0].id);
  // The latest day anything but the end may use. On a fatal year it drops to the day
  // before the killer's first warning, so the diary runs calm, then dangerous, then dead,
  // and the killer's warnings run unbroken to the end.
  let limit = end - 1;
  // Claims a free day as close to `want` as possible, inside [lo, hi].
  const claim = (want, lo, hi) => {
    lo = Math.max(2, lo); hi = Math.min(limit, hi);
    if (lo > hi) return null;
    want = Math.min(hi, Math.max(lo, want));
    for (let d = 0; d <= hi - lo; d++) {
      for (const c of [want + d, want - d]) if (c >= lo && c <= hi && !used.has(c)) { used.add(c); return c; }
    }
    return null;
  };
  // No line is ever written twice, and nothing earlier repeats the last entry.
  const norm = t => t.trim().toLowerCase();
  const seen = new Set([norm(entries[0].text), norm(outcome.endText)]);
  // Quiet lines carry their fragment's id by their text (they are drawn as plain strings).
  const quietAbout = new Map();
  const add = (day, text, tone, about = quietAbout.get(text)) => {
    if (day == null) return null;
    if (seen.has(norm(text))) { used.delete(day); return null; }
    seen.add(norm(text)); entries.push(tagAbout({ day, text, tone }, about)); return day;
  };

  // Warning signs for whatever ends the year, spread through the days before it. When
  // the last line is a survival ("you never trusted a door..."), its threat shows up too.
  const cause = fragments.find(f => f.id === outcome.causeId) || outcome.endFragment || null;
  const omenDays = [];
  // From newFrom on, a killer's warnings come in the last weeks before it strikes, and a
  // danger you live through leaves room after its last warning for how you got through it.
  const resolves = !legacy && outcome.survived && cause && cause.escape && !outcome.endAlly;
  if (cause && cause.omens) {
    const k = cause.omens.length;
    let lo = Math.max(2, Math.min(windowOf(cause)[0], Math.floor(end * 0.4)));
    const top = resolves ? end - 25 : end;
    if (!legacy) lo = Math.max(lo, top - 15 - 15 * k);
    let prev = lo - 1;
    cause.omens.forEach((o, i) => {
      const want = Math.round(lo + ((top - lo) * (i + 1)) / (k + 1)) + rng.int(-2, 2);
      const day = claim(want, prev + 1, end - 1);
      if (day != null && add(day, fill(o, cause), 'omen', cause.id) != null) { prev = day; omenDays.push(day); }
    });
  }
  // What made the killer worse: said between its first warning and its last.
  const worse = !outcome.survived && cause ? aggravation(cause, fragments) : null;
  if (worse && omenDays.length) {
    const last = omenDays[omenDays.length - 1], first = omenDays.length > 1 ? omenDays[0] : Math.max(2, Math.floor(last / 2));
    add(claim(Math.round((first + last) / 2), first + 1 - (omenDays.length > 1 ? 0 : 1), last - 1), fill(worse.line, cause), 'worse', cause.id);
  }
  if (resolves && omenDays.length) {
    const last = omenDays[omenDays.length - 1];
    if (add(claim(last + rng.int(3, 12), last + 1, end - 1), fill(cause.escape, cause), 'close', cause.id) != null) entries[entries.length - 1].src = cause.id;
  }
  if (!outcome.survived && omenDays.length) limit = omenDays[0] - 1;
  // The twist's line always makes the diary, so the budget keeps a slot for it. A twist
  // that saves you and gives no warnings still gets its line, from newFrom on.
  const twistFrag = fragments.find(f => f.id === twistId && f.log && (f !== cause || (!legacy && !f.omens)));
  const maxEntries = legacy ? MAX_ENTRIES : MAX_ENTRIES + 1;
  const room = n => entries.length + n + 1 + (twistFrag ? 1 : 0) <= maxEntries;

  const offCard = [twistId, ...hiddenIds];
  const firstOmen = omenDays.length ? omenDays[0] : end;
  // Who stepped in on the page, and who you have met: no one is met twice.
  const met = new Set(), rescued = new Set();
  const meet = (f, hi) => {
    if (met.has(f.id) || !f.meet) return true;
    const day = claim(rng.int(3, Math.max(3, Math.min(40, hi))), 2, hi);
    if (add(day, fill(f.meet, f), 'bond', f.id) == null) return false;
    met.add(f.id); return true;
  };

  // An either-way creature's thread: meeting it, then what turned it friend or foe. It comes
  // before anything it goes on to do (a rescue, or its own warnings).
  const bonded = fragments.find(f => f.bonded);
  let turnDay = null;
  if (bonded && room(2)) {
    const leadsUp = bonded === cause || bonded === outcome.endAlly;
    const hi = leadsUp ? firstOmen - 2 : Math.min(limit, Math.round(end * 0.6));
    // A few weeks pass between meeting it and how it turned, when the year allows.
    const gap = Math.min(20, Math.max(3, Math.floor((hi - 2) / 3)));
    if (hi >= 8 && meet(bonded, hi - gap)) {
      const from = [...entries].reverse().find(e => e.tone === 'bond').day;
      turnDay = add(claim(rng.int(from + gap, Math.max(from + gap, hi)), from + gap, hi), fill(bonded.bonded.turn, bonded), 'bond', bonded.id);
    }
  }

  // An ally that saw off the danger closing the year steps in after its last warning.
  const endAlly = outcome.endAlly;
  if (endAlly && omenDays.length && room(1)) {
    const last = omenDays[omenDays.length - 1];
    const day = claim(last + rng.int(2, 10), last + 1, end - 1);
    if (day != null) {
      if (room(2)) meet(endAlly, firstOmen - 7);
      if (add(day, fill(endAlly.rescue, endAlly), 'rescue', endAlly.id) != null) rescued.add(endAlly.id);
    }
  }

  // Other dangers, met and (for now) survived. On a fatal year, one of them can leave a
  // lasting cost (its aftermath) that the killer then finds you carrying. An either-way foe,
  // and one danger an ally sees off, always get a thread; the rest are drawn at random.
  const saved = fragments.some(f => f.saves);
  const others = fragments.filter(f => f !== cause && (f.danger || f.dooms) && f.omens && f.omens.length);
  const allyFor = f => allyOf(f, fragments, tags, offCard);
  // A danger a surveyor's trait saw off is told, so the trait's saved line has a story to sit in.
  const guardedIds = ((outcome.explain && outcome.explain.traits) || []).filter(n => n.effect === 'guard').map(n => n.danger);
  const firsts = [
    ...others.filter(f => guardedIds.includes(f.id)),
    ...others.filter(f => f === bonded),
    ...(rescued.size ? [] : others.filter(f => allyFor(f)).slice(0, 1)),
  ];
  const drawn = rng.shuffle(others);
  // From newFrom on, a fatal year tells one other danger at most, so threads do not compete.
  const plotCap = !legacy && (!outcome.survived || tidy) ? 1 : 2;
  const plots = [...new Set([...firsts, ...drawn])].slice(0, Math.max(plotCap, firsts.length));
  let scarred = false;
  for (const f of plots) {
    if (!room(2)) break;
    // The one ally thread a diary tells: this danger's ally meets you, then steps in.
    const by = rescued.size ? null : allyFor(f);
    // Nothing an either-way creature does comes before it turned.
    const after = turnDay != null && (f === bonded || by === bonded) ? turnDay + 1 : 2;
    // A warning is shown only with its outcome, so no thread is left hanging.
    const escaped = neutralised(f, tags) || (f.danger === 'harsh' && !saved);
    // Mid-year it takes an `escape` line (how you got through it this time), or on a fatal
    // year a standalone `aftermath`; `survive` is a year-end summary and reads wrongly here.
    // One aftermath per diary at most.
    const scar = !by && !outcome.survived && f.aftermath && !scarred;
    if (!escaped || !(by || scar || f.escape)) continue;
    // On a fatal year this all ends a week before the killer's first warning, so the
    // two threads do not pile up on the same few days.
    const last = outcome.survived ? limit : limit - 7;
    const [a, b] = windowOf(f);
    const hi = Math.min(b, last - 3);
    if (hi < after) continue;
    // A danger whose season starts too late here shows up earlier instead.
    const lo = Math.max(after, a <= hi ? a : Math.round(hi * 0.3));
    const omenDay = claim(rng.int(lo, hi), after, hi);
    if (omenDay == null) continue;
    // At least a few days pass between a warning and how it turned out.
    const endDay = claim(omenDay + rng.int(scar ? 5 : 3, scar ? 40 : 30), omenDay + 3, last);
    if (endDay == null) { used.delete(omenDay); continue; }
    if (add(omenDay, fill(f.omens[0], f), 'omen', f.id) == null) { used.delete(endDay); continue; }
    if (by) {
      // You meet the ally a week or more before it is needed, when there is room.
      if (room(2)) meet(by, omenDay - 7);
      if (add(endDay, fill(by.rescue, by), 'rescue', by.id) != null) rescued.add(by.id);
    } else if (scar) scarred = add(endDay, fill(f.aftermath, f), 'scar', f.id) != null;
    else if (add(endDay, fill(f.escape, f), 'close', f.id) != null) entries[entries.length - 1].src = f.id;
  }
  // An old injury catches up with you: the killer's `hurt` line, between its warnings.
  if (!legacy && scarred && cause && cause.hurt && omenDays.length > 1 && !outcome.survived) {
    const keep = limit;
    limit = end - 1;
    const first = omenDays[0], last = omenDays[omenDays.length - 1];
    add(claim(Math.round((first + last) / 2) + 2, first + 1, last - 1), fill(cause.hurt, cause), 'worse', cause.id);
    limit = keep;
  }

  // Quiet days: things this planet is like, then generic filler.
  const target = Math.min(legacy ? 7 : 9, Math.max(4, Math.round(end / 50) + 3));

  // A story: one harmless fragment's beats, in order, spread through the year. Beats use
  // the quiet days the diary has room for (after the twist's line); with room for fewer
  // than two, the fragment is just a quiet day. A story cut short drops middle beats, so it
  // still opens and ends properly. Its own rng keeps planets without stories on the diary they had.
  // A world's own story comes first: it is the planet's premise playing out.
  const tellers = fragments.filter(f => f.story && f.story.length && f !== cause);
  const teller = tellers.includes(fragments[0]) ? fragments[0] : tellers.length ? rng.fork('story').pick(tellers) : null;
  // Facts kept off the pick card come out as discoveries, ahead of quiet days.
  const hidden = fragments.filter(f => hiddenIds.includes(f.id) && f.log && f !== teller);
  const spare = Math.max(0, Math.min(target, maxEntries) - entries.length - 1 - (twistFrag && twistFrag !== teller ? 1 : 0));
  const found = hidden.slice(0, spare);
  const roomLeft = spare - found.length;
  // An either-way creature's thread is the planet's story, so it takes the story's place.
  const story = teller && roomLeft >= 2 && turnDay == null ? teller : null;
  const endsStory = !!story && outcome.survived && !outcome.endFragment;
  if (story) {
    const srng = rng.fork('story-days');
    const all = story.story;
    // A survived year with no closing line of its own ends on the story's last beat.
    const body = endsStory ? all.slice(0, -1) : all;
    const k = Math.min(body.length, roomLeft);
    const beats = k < body.length ? [...body.slice(0, k - 1), body[body.length - 1]] : body;
    // A story opens in the first fortnight and spreads its beats over the time it has.
    // From newFrom on, a story is told before the danger closing the year starts its warnings.
    const storyEnd = legacy || !omenDays.length ? Math.min(limit, end - 1) : Math.min(limit, omenDays[0] - 3);
    const first = srng.int(3, 12), span = Math.max(first, Math.round(storyEnd * 0.85));
    let prev = 1;
    for (let i = 0; i < k; i++) {
      const want = (k === 1 ? first : Math.round(first + ((span - first) * i) / (k - 1))) + (i ? srng.int(-3, 3) : 0);
      const day = claim(want, prev + 1, end - 1);
      if (day == null) break;
      prev = day;
      add(day, fill(beats[i], story), 'story', story.id);
    }
  }

  // The twist is hidden until you land, so its line always makes the diary (unless its story already told it).
  const twist = twistFrag && twistFrag !== story ? twistFrag : null;
  // A `late` twist (a reveal about the year so far) waits until the diary has a past.
  const lateDay = twist && twist.late && !legacy ? claim(rng.int(Math.round(end * 0.55), end - 1), Math.round(end * 0.5), end - 1) : null;
  if (tidy && twist && twist.at) { if (end > twist.at) add(claim(twist.at, twist.at, end - 1), fill(twist.log, twist), 'twist', twist.id); }
  else if (lateDay != null) add(lateDay, fill(twist.log, twist), 'twist', twist.id);
  else if (twist) add(claim(rng.int(2, Math.max(2, Math.round(end * 0.6))), 2, end - 1), fill(twist.log, twist), 'twist', twist.id);
  // The diary gets going in the first weeks: if nothing has happened by day 21, the next
  // discovery or quiet day lands in the first fortnight.
  const early = () => !entries.some(e => e.day >= 2 && e.day <= 21);
  // From newFrom on, a quiet day goes in the middle of the longest stretch with nothing in it.
  const gap = () => {
    const days = [...new Set(entries.map(e => e.day))].filter(d => d <= limit).concat(limit + 1).sort((a, b) => a - b);
    let best = null;
    for (let i = 1; i < days.length; i++) if (days[i] - days[i - 1] > 1 && (!best || days[i] - days[i - 1] > best[1] - best[0])) best = [days[i - 1], days[i]];
    return best;
  };
  const gapDay = () => {
    const g = gap();
    return g ? claim(Math.round((g[0] + g[1]) / 2) + rng.int(-4, 4), g[0] + 1, g[1] - 1) : null;
  };
  const quietDay = () => early() ? claim(rng.int(2, 14), 2, 21) ?? claim(rng.int(2, limit), 2, end - 1)
    : !legacy ? gapDay() ?? claim(rng.int(2, limit), 2, end - 1) : claim(rng.int(2, limit), 2, end - 1);
  for (const f of found) {
    const day = add(quietDay(), fill(f.log, f), 'found', f.id);
    if (day != null) entries[entries.length - 1].id = f.id;
  }
  const calm = rng.shuffle(fragments.filter(f => f.log && f !== cause && f !== twist && f !== story && !found.includes(f)
    && !rescued.has(f.id) && !(f.bonded && f.bonded.way === 'foe'))).map(f => { const t = fill(f.log, f); if (!quietAbout.has(t)) quietAbout.set(t, f.id); return t; });
  while (entries.length + 1 < target && room(1) && calm.length) {
    const day = quietDay();
    if (day == null) break;
    add(day, calm.shift(), 'calm');
  }
  const fits = g => !(g.excludes || []).some(t => tags.includes(t)) && !(legacy && g.fresh) && (!g.requiresAny || g.requiresAny.some(t => tags.includes(t)));
  let generic = 0;
  for (const g of rng.shuffle(GENERIC_LOG.filter(fits))) {
    if (entries.length + 1 >= target || !room(1) || generic >= MAX_GENERIC) break;
    const lo = g.from || 2, hi = g.by || end - 1;
    if (lo > limit) continue;
    const g2 = !legacy && gap();
    const want = !legacy && early() && lo <= 14 ? rng.int(lo, 14) : g2 ? Math.round((g2[0] + g2[1]) / 2) : rng.int(lo, Math.min(hi, limit));
    if (add(claim(want, lo, hi), fill(g.text), 'calm') != null) { generic++; entries[entries.length - 1].generic = true; }
  }

  // From newFrom on, no long stretch goes by with nothing in it: whatever quiet lines are
  // left fill any gap of more than ten weeks, a line or two over the usual length if need be.
  if (!legacy) {
    const unused = GENERIC_LOG.filter(g => fits(g) && !g.from && !g.by && !seen.has(norm(g.text)));
    const spareLines = [...calm, ...rng.shuffle(unused).slice(0, Math.max(0, MAX_GENERIC - generic)).map(g => fill(g.text))];
    for (let n = 0; n < 3 && spareLines.length; n++) {
      const g = gap();
      if (!g || g[1] - g[0] <= 70 || entries.length + 1 >= maxEntries + 1) break;
      const [lo, hi] = early() ? [2, 21] : [g[0] + 1, g[1] - 1];
      let placed = false;
      while (spareLines.length && !placed) placed = add(claim(early() ? rng.int(2, 14) : Math.round((g[0] + g[1]) / 2) + rng.int(-5, 5), lo, hi), spareLines.shift(), 'calm') != null;
    }
  }

  const last = tagAbout({ day: end, text: cap(outcome.endText), tone: outcome.survived ? 'alive' : 'dead' }, endsStory ? story.id : (cause && cause.id) || null);
  if (endsStory) {
    last.text = fill(story.story[story.story.length - 1], story);
    outcome.line = `Day ${end}: ${uncap(last.text)}`;
  }
  // Dead on arrival: the landing and the ending share day 1.
  if (end === 1) { last.text = `${entries[0].text} ${last.text}`; entries.shift(); }
  entries.push(last);
  return entries.sort((a, b) => a.day - b.day);
}

// A surveyor's own lines in the diary, on their own stream (`trait`), so wording never moves
// an outcome. When a trait decided the year, its `saved` or `got` line says so: after the
// killer's last warning on a fatal year, in the longest quiet stretch otherwise. A full
// diary gives up a generic line for it, or failing that a plain quiet day. Sometimes a generic quiet day is told in the
// surveyor's voice instead (`quiet`): it takes that line's place, never adding one.
const TRAIT_QUIET = 0.6;
const MAX_LOG = MAX_ENTRIES + 1;
// An event line is a string, or `{ kinds, text }` for one told only on dangers of those kinds.
const lineFits = (l, kinds) => typeof l === 'string' || l.kinds.some(k => kinds.includes(k));
function traitLines(outcome, surveyor, rng, ctx, fragments) {
  const log = outcome.log, ex = outcome.explain, notes = ex.traits || [];
  const byId = id => surveyor.traits.find(t => t.id === id);
  const end = outcome.day;
  const used = new Set(log.map(e => e.day));
  const free = (lo, hi, want) => {
    lo = Math.max(2, lo); hi = Math.min(end - 1, hi);
    for (let d = 0; d <= hi - lo; d++) for (const c of [want + d, want - d]) if (c >= lo && c <= hi && !used.has(c)) return c;
    return null;
  };
  const generics = () => log.filter(e => e.generic);
  const note = (t, effect) => { if (!notes.some(n => n.id === t.id && n.effect === effect)) notes.push({ id: t.id, effect, danger: null }); };
  // The event: the trait that decided the year, and which of its lines tells it.
  let event = null;
  if (!outcome.survived) {
    const w = ex.worsened.find(x => x.danger === outcome.causeId && String(x.by).startsWith('trait:'));
    const t = w ? byId(w.by.slice(6)) : null;
    const r = notes.find(n => n.effect === 'risk');
    event = t ? [t, 'got'] : r ? [byId(r.id), 'got'] : null;
  } else {
    const g = notes.find(n => n.effect === 'guard'), r = notes.find(n => n.effect === 'risk');
    event = g ? [byId(g.id), 'saved'] : r ? [byId(r.id), 'saved'] : null;
  }
  // A luck line hangs on the warnings, so a year that showed none tells none.
  if (event && event[0] && typeof event[0].risk === 'number' && !log.some(e => e.tone === 'omen')) event = null;
  // A guard's saved line sits just before how you got through its danger: no thread, no line.
  if (event && event[1] === 'saved' && event[0].guards) {
    const g = notes.find(n => n.id === event[0].id && n.effect === 'guard');
    if (!g || !log.some(e => e.src === g.danger)) event = null;
  }
  if (event && event[0] && event[0].lines && (event[0].lines[event[1]] || []).length) {
    const [t, kind] = event;
    // The danger it was about: the killer, or the one this trait saw off.
    const about = kind === 'got' ? outcome.causeId : (notes.find(n => n.id === t.id && n.effect === 'guard') || {}).danger;
    const aboutF = (fragments || []).find(f => f.id === about) || {};
    const kinds = aboutF.kind || [];
    // Prefer the line for the danger's main kind among those the trait touches (toothed flowers
    // are plants first, bites second).
    const main = kinds.find(k => (t.guards || t.exposes || []).includes(k));
    const best = t.lines[kind].filter(l => typeof l !== 'string' && l.kinds.includes(main));
    const fits = best.length ? best : t.lines[kind].filter(l => lineFits(l, kinds));
    const line = rng.pick(fits.length ? fits : t.lines[kind]);
    // "{thing}": the danger by name ("the hermit crabs"), else by the kind the trait touched.
    const thing = aboutF.noun || (surveyor.kindNouns || {})[main] || 'the danger';
    const text = cap(fillTemplate((typeof line === 'string' ? line : line.text).replace(/\{thing\}/g, thing), rng, ctx, {}));
    const omens = log.filter(e => e.tone === 'omen').map(e => e.day);
    const lastOmen = omens.length ? omens[omens.length - 1] : null;
    let day;
    if (!outcome.survived) day = lastOmen != null ? free(lastOmen + 1, end - 1, Math.round((lastOmen + end) / 2)) ?? free(end - 30, end - 1, end - 3) : free(end - 30, end - 1, end - 3);
    else {
      // Just before how you got through the danger it saw off, when the diary tells that.
      const guarded = kind === 'saved' && notes.find(n => n.id === t.id && n.effect === 'guard');
      const close = guarded && log.find(e => e.src === guarded.danger);
      day = close ? free(close.day - 20, close.day - 1, close.day - 1) : null;
      if (day == null) day = lastOmen != null ? free(lastOmen + 1, Math.min(end - 1, lastOmen + 30), lastOmen + 5) : free(2, end - 1, Math.round(end / 2));
    }
    const room = log.length < MAX_LOG;
    // A full diary gives up a generic line, else its latest plain quiet day (never day 1).
    const spare = room ? null : generics()[0] || [...log].reverse().find(e => e.tone === 'calm' && e.day > 1 && e.day !== day);
    if (day != null && (room || spare)) {
      if (spare) log.splice(log.indexOf(spare), 1);
      log.push(tagAbout({ day, text, tone: kind === 'got' ? 'worse' : 'close' }, about));
      log.sort((a, b) => a.day - b.day);
    }
  }
  // A quiet day in the surveyor's voice.
  const g = generics();
  const voiced = surveyor.traits.filter(t => t.lines && (t.lines.quiet || []).length);
  if (g.length && voiced.length && rng.chance(TRAIT_QUIET)) {
    const t = rng.pick(voiced);
    const e = rng.pick(g);
    const text = cap(fillTemplate(rng.pick(t.lines.quiet), rng, ctx, {}));
    if (!log.some(x => x.text === text)) { e.text = text; delete e.generic; note(t, 'line'); }
  }
  if (notes.length) ex.traits = notes;
}
