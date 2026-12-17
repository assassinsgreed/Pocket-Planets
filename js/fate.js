// Decides whether a year on a planet ends well. Pure and deterministic given rng.
import { fillTemplate } from './text.js';

const DEFAULT_WINDOW = { lethal: [1, 30], harsh: [60, 300] };
const GENERIC_SURVIVE = [
  'you mark the anniversary by talking to a rock you have named Gerald.',
  'you are thinner, stranger, and very much alive.',
  'the company sends a form asking you to rate your stay.',
  'you have stopped flinching at the noises. Mostly.',
];

const neutralised = (f, tags) => (f.counters || []).some(t => tags.includes(t));
const windowOf = f => f.window || DEFAULT_WINDOW[f.danger] || [1, 365];

/**
 * @param {object[]} fragments fragment records in reveal order
 * @param {string[]} tags all tags on the planet
 * @param {object} rng seeded rng
 * @param {object} [ctx] template context (e.g. { name })
 * @param {{harshRisk?: number}} [opts] chance that a lone uncountered harsh fragment still kills
 */
export function evaluateFate(fragments, tags, rng, ctx = {}, { harshRisk = 0 } = {}) {
  const fill = (text, f) => fillTemplate(text, rng, ctx, f);
  const die = f => {
    const [a, b] = windowOf(f);
    const day = rng.int(a, b);
    return { survived: false, day, line: `Day ${day}: ${fill(f.death || 'it did not go well.', f)}`, causeId: f.id };
  };
  const live = text => ({ survived: true, day: 365, line: `Day 365: ${text}`, causeId: null });

  const saver = fragments.find(f => f.saves);
  if (saver) return live(fill(saver.survive || rng.pick(GENERIC_SURVIVE), saver));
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
  return live(chosen ? fill(chosen.survive, chosen) : rng.pick(GENERIC_SURVIVE));
}
