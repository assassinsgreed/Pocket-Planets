// Album snapshots: what the Records keep of a planet you picked, survived or died. Planets are
// stored, not regenerated, because content changes would alter old planets. A snapshot holds
// what the reveal showed (js/ui/detail.js draws both); older ones lack pip, brochure, why and
// the facts' chips, and are shown without them.
import { explainChips, explainSummary, luckLine, traitLine } from './ui/explain.js';
import { classOf, traitsOf, traitSign } from './surveyor.js';

/**
 * A compact snapshot of the planet picked in a round.
 * @param {object} round a daily or endless round with a pick
 * @param {string} dateKey the day it was played (YYYY-MM-DD)
 */
export function albumEntry(round, dateKey) {
  const slot = round.picked;
  const p = round.planets[slot];
  const fate = p.fate;
  const chips = explainChips(p, true);
  return {
    key: p.key,
    date: dateKey,
    mode: round.mode,
    round: round.mode === 'endless' ? round.round : null,
    slot,
    name: p.name,
    visual: p.visual,
    stats: p.stats,
    survived: !!fate.survived,
    day: fate.day,
    line: fate.line,
    modifier: (p.modifier && p.modifier.title) || null,
    rare: p.rare || null,
    pip: p.pip ? { stars: p.pip.stars, comment: p.pip.comment } : null,
    brochure: p.brochure || null,
    // Why your year went the way it did, and whether luck came into it, as the reveal said.
    why: [explainSummary(p), traitLine(p), luckLine(p)].filter(Boolean),
    facts: p.lines.map(l => {
      const f = { kind: l.hidden ? 'found' : l.kind, text: l.text };
      if (l.danger) f.danger = l.danger;
      const c = chips.get(l.id);
      if (c && c.length) f.chips = c.map(({ kind, text }) => ({ kind, text }));
      return f;
    }),
    log: fate.log.map(e => ({ day: e.day, text: e.text, tone: e.tone })),
    surveyor: surveyorSnapshot(round),
  };
}

/** Who played, as they were: names and blurbs copied, so a content change never rewrites them. Endless keeps traits not yet learned unnamed. */
export function surveyorSnapshot(round) {
  const s = round.surveyor;
  if (!s) return null;
  const cls = classOf(s);
  const known = round.mode === 'endless' && round.crew ? new Set([s.traits[0], ...round.crew.known]) : null;
  return {
    name: s.name, classId: s.classId, className: cls ? cls.name : s.classId, look: s.look,
    traits: traitsOf(s).map(t => ({ id: t.id, name: t.name, blurb: t.blurb, sign: traitSign(t), ...(known && !known.has(t.id) ? { hidden: true } : {}) })),
  };
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** "2026-12-17" → "17 DEC 2026". */
export function fmtDate(key) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(key || '');
  return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : String(key || '');
}

/** The entry's place in time, e.g. "17 DEC 2026" or "ENDLESS · 17 DEC 2026 · ROUND 3". */
export function entryWhen(e) {
  return e.mode === 'endless' ? `ENDLESS · ${fmtDate(e.date)} · ROUND ${(e.round ?? 0) + 1}` : fmtDate(e.date);
}
