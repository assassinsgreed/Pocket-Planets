// Decides whether a year on a planet ends well, and writes the diary of that year.
// Pure and deterministic given rng.
import { fillTemplate } from './text.js';

const DEFAULT_WINDOW = { lethal: [1, 30], harsh: [60, 300] };
const GENERIC_SURVIVE = [
  'you mark the anniversary by talking to a rock you have named Gerald.',
  'you are thinner, stranger, and very much alive.',
  'the company sends a form asking you to rate your stay.',
  'you have stopped flinching at the noises. Mostly.',
];
const ARRIVALS = [
  'The Brightwell shuttle drops you on {name}, wishes you luck, and leaves very quickly.',
  'You land on {name}. The pilot does not turn the engines off.',
  'Touchdown on {name}. A recorded voice welcomes you to your new forever(ish) home.',
  'You step off the shuttle onto {name}. Your welcome pack contains a torch and a brochure.',
  'The shuttle leaves you on {name} with a crate of supplies and a cheerful wave.',
];
// Quiet days, for when a planet has little else to say. `by`: the latest day the line
// still makes sense on; `excludes`: planet tags it would contradict.
const DRY_LAND = ['ocean', 'gas'];
const GENERIC_LOG = [
  { text: 'You finish building the dome. It is slightly crooked, but it is yours.', by: 30 },
  { text: 'You start a diary. This is it.', by: 6 },
  { text: 'You run out of coffee. The mood in the dome changes.', from: 40 },
  { text: 'You name the nearest hill. The hill does not respond.', excludes: DRY_LAND },
  { text: 'A supply drone arrives with forty tins of beans and a motivational poster.' },
  { text: 'You try to call home. The signal takes eleven minutes each way, so you mostly talk to yourself.' },
  { text: 'You grow a tomato. It is small and lopsided, and you are very proud of it.', from: 30 },
  { text: 'You catch yourself humming the Brightwell jingle and have to sit down for a while.' },
  { text: 'A quiet day. You repair a seal, eat some beans, and watch the sky.' },
  { text: 'You realise you have not spoken out loud in a week, and say hello to the dome.', from: 20 },
  { text: 'The water recycler makes a new noise. You decide not to think about it.' },
  { text: 'You find a rock that looks a bit like your aunt. You keep it.', excludes: DRY_LAND },
  { text: 'Brightwell sends a survey: "How likely are you to recommend this planet to a friend?"' },
  { text: 'You walk further from the dome than ever before, then hurry back before dark.', excludes: DRY_LAND },
];
// Generic lines say nothing about the planet, so a diary carries only a few of them.
const MAX_GENERIC = 2;

const neutralised = (f, tags) => (f.counters || []).some(t => tags.includes(t));
const windowOf = f => f.window || DEFAULT_WINDOW[f.danger] || [1, 365];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * @param {object[]} fragments fragment records in reveal order
 * @param {string[]} tags all tags on the planet
 * @param {object} rng seeded rng
 * @param {object} [ctx] template context (e.g. { name })
 * @param {{harshRisk?: number, twistId?: string}} [opts] harshRisk: chance that a lone uncountered
 *   harsh fragment still kills; twistId: the planet's twist, whose diary line always appears
 * @returns {{survived: boolean, day: number, line: string, causeId: string|null, log: {day: number, text: string, tone: string}[]}}
 */
export function evaluateFate(fragments, tags, rng, ctx = {}, opts = {}) {
  const outcome = decide(fragments, tags, rng, ctx, opts);
  outcome.log = buildLog(fragments, tags, outcome, rng.fork('log'), ctx, opts.twistId);
  delete outcome.endText;
  delete outcome.endFragment;
  return outcome;
}

function decide(fragments, tags, rng, ctx, { harshRisk = 0 } = {}) {
  const fill = (text, f) => fillTemplate(text, rng, ctx, f);
  const die = f => {
    const [a, b] = windowOf(f);
    const day = rng.int(a, b);
    const text = fill(f.death || 'it did not go well.', f);
    return { survived: false, day, line: `Day ${day}: ${text}`, causeId: f.id, endText: text };
  };
  // endFragment: the fragment whose survive line closes the year, so the diary can set it up.
  const live = (text, f = null) => ({ survived: true, day: 365, line: `Day 365: ${text}`, causeId: null, endText: text, endFragment: f });

  const saver = fragments.find(f => f.saves);
  if (saver) return live(fill(saver.survive || rng.pick(GENERIC_SURVIVE), saver), saver.survive ? saver : null);
  const doomer = fragments.find(f => f.dooms);
  if (doomer) return die(doomer);

  const byStart = (a, b) => windowOf(a)[0] - windowOf(b)[0];
  const lethal = fragments.filter(f => f.danger === 'lethal' && !neutralised(f, tags)).sort(byStart);
  if (lethal.length) return die(lethal[0]);
  const harsh = fragments.filter(f => f.danger === 'harsh' && !neutralised(f, tags)).sort(byStart);
  if (harsh.length >= 2) return die(harsh[1]);
  const riskRoll = rng.next();
  if (harsh.length === 1 && riskRoll < harshRisk) return die(harsh[0]);

  const candidates = [
    ...harsh.filter(f => f.survive),
    ...fragments.filter(f => f.danger && neutralised(f, tags) && f.survive),
    ...fragments.filter(f => !f.danger && f.survive),
  ];
  const chosen = candidates[0];
  return live(chosen ? fill(chosen.survive, chosen) : rng.pick(GENERIC_SURVIVE), chosen || null);
}

/**
 * The year as a short diary: an arrival, quiet days, warning signs, close calls,
 * and the final entry. Days strictly increase and the last entry is the fate's day.
 */
function buildLog(fragments, tags, outcome, rng, ctx, twistId) {
  const fill = (text, f) => fillTemplate(text, rng, ctx, f || {});
  const end = outcome.day;
  const used = new Set([1, end]);
  const entries = [{ day: 1, text: fill(rng.pick(ARRIVALS)), tone: 'calm' }];
  // Claims a free day as close to `want` as possible, inside [lo, hi].
  const claim = (want, lo, hi) => {
    lo = Math.max(2, lo); hi = Math.min(end - 1, hi);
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
  const add = (day, text, tone) => {
    if (day == null) return null;
    if (seen.has(norm(text))) { used.delete(day); return null; }
    seen.add(norm(text)); entries.push({ day, text, tone }); return day;
  };

  // Warning signs for whatever ends the year, spread through the days before it. When
  // the last line is a survival ("you never trusted a door..."), its threat shows up too.
  const cause = fragments.find(f => f.id === outcome.causeId) || outcome.endFragment || null;
  if (cause && cause.omens) {
    const k = cause.omens.length;
    const lo = Math.max(2, Math.min(windowOf(cause)[0], Math.floor(end * 0.4)));
    let prev = lo - 1;
    cause.omens.forEach((o, i) => {
      const want = Math.round(lo + ((end - lo) * (i + 1)) / (k + 1)) + rng.int(-2, 2);
      const day = claim(want, prev + 1, end - 1);
      if (day != null) { prev = day; add(day, fill(o, cause), 'omen'); }
    });
  }

  // Other dangers, met and (for now) survived.
  const saved = fragments.some(f => f.saves);
  const others = fragments.filter(f => f !== cause && (f.danger || f.dooms) && f.omens && f.omens.length);
  for (const f of rng.shuffle(others).slice(0, 2)) {
    const [a, b] = windowOf(f);
    const hi = Math.min(b, end - 1);
    const omenDay = claim(rng.int(Math.min(a, hi), hi), 2, end - 2);
    if (omenDay == null) continue;
    add(omenDay, fill(f.omens[0], f), 'omen');
    const escaped = neutralised(f, tags) || (f.danger === 'harsh' && !saved);
    if (escaped && f.survive) add(claim(omenDay + rng.int(3, 30), omenDay + 1, end - 1), cap(fill(f.survive, f)), 'close');
  }

  // Quiet days: things this planet is like, then generic filler.
  const target = Math.min(7, Math.max(4, Math.round(end / 50) + 3));

  // A story: one harmless fragment's beats, in order, spread through the year. Beats use
  // the quiet days the diary has room for (after the twist's line); with room for fewer
  // than two, the fragment is just a quiet day. A story cut short drops middle beats, so it
  // still opens and ends properly. Its own rng keeps planets without stories on the diary they had.
  const tellers = fragments.filter(f => f.story && f.story.length && f !== cause);
  const teller = tellers.length ? rng.fork('story').pick(tellers) : null;
  const twistFrag = fragments.find(f => f.id === twistId && f.log && f !== cause);
  const room = target - entries.length - 1 - (twistFrag && twistFrag !== teller ? 1 : 0);
  const story = teller && room >= 2 ? teller : null;
  if (story) {
    const srng = rng.fork('story-days');
    const all = story.story;
    const k = Math.min(all.length, room);
    const beats = k < all.length ? [...all.slice(0, k - 1), all[all.length - 1]] : all;
    let prev = 1;
    for (let i = 0; i < k; i++) {
      const want = Math.round(2 + ((end - 3) * (i + 1)) / (k + 1)) + srng.int(-3, 3);
      const day = claim(want, prev + 1, end - 1);
      if (day == null) break;
      prev = day;
      add(day, fill(beats[i], story), 'story');
    }
  }

  // The twist is hidden until you land, so its line always makes the diary (unless its story already told it).
  const twist = twistFrag && twistFrag !== story ? twistFrag : null;
  if (twist) add(claim(rng.int(2, Math.max(2, Math.round(end * 0.6))), 2, end - 1), fill(twist.log, twist), 'twist');
  const calm = rng.shuffle(fragments.filter(f => f.log && f !== cause && f !== twist && f !== story)).map(f => fill(f.log, f));
  while (entries.length + 1 < target && calm.length) {
    const day = claim(rng.int(2, end - 1), 2, end - 1);
    if (day == null) break;
    add(day, calm.shift(), 'calm');
  }
  const fits = g => !(g.excludes || []).some(t => tags.includes(t));
  let generic = 0;
  for (const g of rng.shuffle(GENERIC_LOG.filter(fits))) {
    if (entries.length + 1 >= target || generic >= MAX_GENERIC) break;
    const lo = g.from || 2, hi = g.by || end - 1;
    if (lo > end - 1) continue;
    if (add(claim(rng.int(lo, Math.min(hi, end - 1)), lo, hi), fill(g.text), 'calm') != null) generic++;
  }

  const last = { day: end, text: cap(outcome.endText), tone: outcome.survived ? 'alive' : 'dead' };
  // Dead on arrival: the landing and the ending share day 1.
  if (end === 1) { last.text = `${entries[0].text} ${last.text}`; entries.shift(); }
  entries.push(last);
  return entries.sort((a, b) => a.day - b.day);
}
