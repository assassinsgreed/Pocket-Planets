// Album snapshots: what the album keeps of a planet you picked, lived or died. Planets are stored,
// not regenerated, because content changes would alter old planets.

/**
 * A compact snapshot of the planet picked in a round.
 * @param {object} round a daily or endless round with a pick
 * @param {string} dateKey the day it was played (YYYY-MM-DD)
 */
export function albumEntry(round, dateKey) {
  const slot = round.picked;
  const p = round.planets[slot];
  const fate = p.fate;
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
    facts: p.lines.map(l => {
      const f = { kind: l.hidden ? 'found' : l.kind, text: l.text };
      if (l.danger) f.danger = l.danger;
      return f;
    }),
    log: fate.log.map(e => ({ day: e.day, text: e.text, tone: e.tone })),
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
