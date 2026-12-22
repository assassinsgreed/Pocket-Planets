// "Why it happened": turns a planet's fate.explain (fragment ids, see the round 2 spec)
// into chips on its facts and a short summary. No DOM here, so it can be tested.
// Everything is optional: a planet without fate.explain gets no chips and no summary.
// A surveyor's trait is credited as `by: 'trait:<id>'`: it has no fact of its own, so its chip
// goes on the danger it touched, and traitLine says what it did.
import { CONTENT } from '../content/index.js';
import { KINDS, KIND_NOUNS } from '../content/kinds.js';

export const KIND_NOUN = KIND_NOUNS;

const TRAIT = 'trait:';
const isTrait = by => typeof by === 'string' && by.startsWith(TRAIT);
/** A trait's name, by id (null for one the content doesn't have). */
export const traitName = id => (CONTENT.surveyors.traits[id] || {}).name || null;

const ARTICLE = { world: 'the world itself', sky: 'the sky', quirk: 'a local quirk', life: 'the local life', twist: 'the twist', clue: 'the twist', found: 'a quirk you found' };
const what = line => (line ? ARTICLE[line.hidden ? 'found' : line.kind] || 'something here' : 'something here');
const list = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * Chips for each fact, by line id: [{ kind: 'killed'|'saved'|'worse'|'countered'|'friend'|'foe'|'won'|'lost', text }].
 * Your own planet says what happened; the others say what would have.
 */
// traitName: names a trait for its chip; endless passes one that hides traits not yet learned.
export function explainChips(planet, isPick, { traitName: nameOf = traitName } = {}) {
  const ex = planet && planet.fate && planet.fate.explain;
  const out = new Map();
  if (!ex) return out;
  const add = (id, kind, text) => {
    if (!id) return;
    const chips = out.get(id) || [];
    if (!chips.some(c => c.kind === kind)) chips.push({ kind, text });
    out.set(id, chips);
  };
  const trait = by => String(nameOf(by.slice(TRAIT.length)) || 'A TRAIT').toUpperCase();
  add(ex.killedBy, 'killed', isPick ? 'KILLED YOU' : 'WOULD KILL YOU');
  for (const w of ex.worsened || []) {
    if (isTrait(w.by)) add(w.danger, 'worse', `${trait(w.by)} ${isPick ? 'MADE IT WORSE' : 'MAKES IT WORSE'}`);
    else add(w.by, 'worse', isPick ? 'MADE IT WORSE' : 'MAKES IT WORSE');
  }
  for (const s of ex.saved || []) {
    if (isTrait(s.by)) { add(s.danger, 'countered', `${trait(s.by)} ${isPick ? 'SAW IT OFF' : 'WOULD SEE IT OFF'}`); continue; }
    add(s.by, 'saved', isPick ? 'SAVED YOU' : 'WOULD SAVE YOU');
    add(s.danger, 'countered', 'COUNTERED');
  }
  // Either-way creatures: which way each went, and the fact that tipped it.
  for (const b of ex.bonds || []) {
    const friend = b.way === 'friend';
    add(b.creature, friend ? 'friend' : 'foe', isPick ? (friend ? 'BEFRIENDED YOU' : 'FELL OUT WITH YOU') : (friend ? 'WOULD BEFRIEND YOU' : 'WOULD FALL OUT WITH YOU'));
    add(b.by, friend ? 'won' : 'lost', friend ? 'WON IT OVER' : 'PUT IT OFF');
  }
  return out;
}

/** One line on why your year went the way it did, or null when there's nothing to say. */
export function explainSummary(planet) {
  const ex = planet && planet.fate && planet.fate.explain;
  if (!ex) return null;
  const byId = new Map((planet.lines || []).map(l => [l.id, l]));
  if (!planet.fate.survived) {
    if (!ex.killedBy) return null;
    const worse = (ex.worsened || []).filter(w => w.danger === ex.killedBy && !isTrait(w.by)).map(w => what(byId.get(w.by)));
    return `What killed you: ${what(byId.get(ex.killedBy))}${worse.length ? `, made worse by ${list([...new Set(worse)])}` : ''}.`;
  }
  // A save with no known fact behind it (by: null) still counts, but names nothing.
  // A trait's save is traitLine's to tell.
  const saved = (ex.saved || []).filter(s => !isTrait(s.by));
  const savers = [...new Set(saved.filter(s => s.by).map(s => what(byId.get(s.by))))];
  if (!savers.length && saved.length) return 'Something here kept the danger off you.';
  if (!savers.length && (ex.saved || []).length) return null;
  if (savers.length) return `What saved you: ${list(savers)}.`;
  const friends = (ex.bonds || []).filter(b => b.way === 'friend');
  if (friends.length) return `You made a friend of ${list(friends.map(b => what(byId.get(b.creature))))}.`;
  if (ex.luck) return null;   // the luck line says it
  if ((ex.traits || []).some(t => t.effect === 'risk')) return null;   // traitLine says it
  const dangerous = (planet.lines || []).some(l => l.danger);
  return dangerous ? null : 'Nothing here was out to get you.';
}

/** The luck line, or null. */
export function luckLine(planet, isPick = true) {
  const luck = planet && planet.fate && planet.fate.explain && planet.fate.explain.luck;
  if (luck === 'lucky') return isPick ? 'Luck was on your side: that danger often kills.' : 'Luck: you would have got away with it this time.';
  if (luck === 'unlucky') return isPick ? 'Bad luck: most surveyors live through that.' : 'Bad luck: most surveyors would have lived through that.';
  return null;
}

/**
 * One line on what the surveyor's traits did, when one decided the year, or null. Died: the
 * trait that made the killer worse, else the one that tipped the odds. Lived: the traits that
 * saw a danger off, else the one that tipped the odds your way.
 */
export function traitLine(planet, { traitName: nameOf = traitName } = {}) {
  const ex = planet && planet.fate && planet.fate.explain;
  if (!ex) return null;
  const byId = new Map((planet.lines || []).map(l => [l.id, l]));
  const name = id => nameOf(id) || 'Something about you';
  // The danger, by the kind the trait touched ("the spores"), else by its line ("the sky").
  const danger = (dangerId, traitId, side) => {
    const t = CONTENT.surveyors.traits[traitId] || {};
    const k = (KINDS[dangerId] || []).find(x => (t[side] || []).includes(x)) || (KINDS[dangerId] || [])[0];
    return KIND_NOUN[k] || what(byId.get(dangerId));
  };
  const risk = (ex.traits || []).find(t => t.effect === 'risk');
  if (!planet.fate.survived) {
    const w = (ex.worsened || []).find(x => x.danger === ex.killedBy && isTrait(x.by));
    if (w) { const id = w.by.slice(TRAIT.length); return `${name(id)} made ${danger(w.danger, id, 'exposes')} worse.`; }
    return risk ? `${name(risk.id)} pushed your luck too far.` : null;
  }
  const guards = (ex.saved || []).filter(s => isTrait(s.by));
  if (guards.length) {
    const names = [...new Set(guards.map(s => name(s.by.slice(TRAIT.length))))];
    const whats = [...new Set(guards.map(s => danger(s.danger, s.by.slice(TRAIT.length), 'guards')))];
    return `${list(names)} saw you through ${list(whats)}.`;
  }
  return risk ? `${name(risk.id)} kept bad luck at bay.` : null;
}
