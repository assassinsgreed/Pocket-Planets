// Surveyors: who you play a year as. A class (with its fixed trait), 1–2 random traits from the
// class's pool, a name and a look, all from seeded streams so everyone gets the same surveyor:
// the daily one by date, endless ones by the day's run and how many have died so far.
// Traits change how a year goes (js/fate.js); planets never depend on the surveyor.
import { createRng } from './rng.js';
import { CONTENT } from './content/index.js';

// Look options, drawn as indices so the renderer (js/render/surveyor.js) owns the colours.
export const LOOKS = { skin: 6, suit: 6, hair: ['none', 'short', 'long', 'bun', 'curly', 'crop'], hairColour: 6, propColour: 4 };
const TWO_TRAITS = 0.5;

/**
 * A surveyor from a seed key: class on the seed itself, random traits on fork('traits'), name
 * on fork('name') and look on fork('look'), so a new name list never changes anyone's traits.
 * `notClass` leaves one class out (endless never sends the same class twice running).
 * @returns {{ seed: string, classId: string, name: string, traits: string[], look: object }}
 */
export function rollSurveyor(seed, content = CONTENT, { notClass = null } = {}) {
  const S = content.surveyors;
  const rng = createRng(seed);
  const cls = rng.pick(S.classes.filter(c => c.id !== notClass));
  const tr = rng.fork('traits');
  const want = tr.chance(TWO_TRAITS) ? 2 : 1;
  const picked = [];
  const clashes = (a, b) => (S.traits[a].clashes || []).includes(b);
  for (let i = 0; i < want; i++) {
    const ok = cls.pool.filter(id => !picked.includes(id) && !picked.some(p => clashes(p, id)));
    if (!ok.length) break;
    picked.push(tr.pick(ok));
  }
  const nm = rng.fork('name');
  const name = `${nm.pick(S.firstNames)} ${nm.pick(S.surnames)}`;
  const lk = rng.fork('look');
  const look = {
    skin: lk.int(0, LOOKS.skin - 1), suit: lk.int(0, LOOKS.suit - 1), hair: lk.pick(LOOKS.hair),
    hairColour: lk.int(0, LOOKS.hairColour - 1), propColour: lk.int(0, LOOKS.propColour - 1),
  };
  return { seed, classId: cls.id, name, traits: [cls.fixed, ...picked], look };
}

const dateOf = key => { const m = /\d{4}-\d\d-\d\d/.exec(key || ''); return m ? m[0] : null; };
/** True when a round (by seed key or date) is from the day surveyors began. */
export function hasSurveyors(key, content = CONTENT) {
  const d = dateOf(key);
  return !!(d && content.charactersFrom && d >= content.charactersFrom);
}

/** The day's surveyor, the same for everyone; null before charactersFrom. */
export function dailySurveyor(dateKey, content = CONTENT) {
  return hasSurveyors(dateKey, content) ? rollSurveyor(`${dateKey}#surveyor`, content) : null;
}

const crewCache = new Map();
/** Endless surveyor n of the day's run (0 first, +1 per death); null before charactersFrom. */
export function crewSurveyor(runId, n, content = CONTENT) {
  if (!hasSurveyors(runId, content) || !Number.isInteger(n) || n < 0) return null;
  const key = `${runId}|${n}`;
  if (content === CONTENT && crewCache.has(key)) return crewCache.get(key);
  const prev = n > 0 ? crewSurveyor(runId, n - 1, content).classId : null;
  const s = rollSurveyor(`endless:${runId}#crew:${n}`, content, { notClass: prev });
  if (content === CONTENT) crewCache.set(key, s);
  return s;
}

/** The surveyor for a round's seed key: the daily one, or endless crew member `crewN`. */
export function surveyorFor(seedKey, crewN = 0, content = CONTENT) {
  const m = /^endless:(\d{4}-\d\d-\d\d):/.exec(seedKey || '');
  return m ? crewSurveyor(m[1], crewN, content) : dailySurveyor(seedKey, content);
}

/** The surveyor's class record. */
export const classOf = (s, content = CONTENT) => (s ? content.surveyors.classes.find(c => c.id === s.classId) || null : null);
/** The surveyor's traits as records `{ id, name, blurb, guards?, exposes?, risk?, ... }`, fixed first. */
export const traitsOf = (s, content = CONTENT) => (s ? s.traits.map(id => ({ id, ...content.surveyors.traits[id] })).filter(t => t.name) : []);
/** Whether a trait helps you (+) or hurts you (-): 'good' or 'bad'. */
export const traitSign = t => (t.guards || (typeof t.risk === 'number' && t.risk < 1) ? 'good' : 'bad');
