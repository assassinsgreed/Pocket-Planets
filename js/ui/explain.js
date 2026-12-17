// "Why it happened": turns a planet's fate.explain (fragment ids, see the round 2 spec)
// into chips on its facts and a short summary. No DOM here, so it can be tested.
// Everything is optional: a planet without fate.explain gets no chips and no summary.

const ARTICLE = { world: 'the world itself', sky: 'the sky', quirk: 'a local quirk', life: 'the local life', twist: 'the twist', clue: 'the twist', found: 'a quirk you found' };
const what = line => (line ? ARTICLE[line.hidden ? 'found' : line.kind] || 'something here' : 'something here');
const list = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * Chips for each fact, by line id: [{ kind: 'killed'|'saved'|'worse'|'countered'|'friend'|'foe'|'won'|'lost', text }].
 * Your own planet says what happened; the others say what would have.
 */
export function explainChips(planet, isPick) {
  const ex = planet && planet.fate && planet.fate.explain;
  const out = new Map();
  if (!ex) return out;
  const add = (id, kind, text) => {
    if (!id) return;
    const chips = out.get(id) || [];
    if (!chips.some(c => c.kind === kind)) chips.push({ kind, text });
    out.set(id, chips);
  };
  add(ex.killedBy, 'killed', isPick ? 'KILLED YOU' : 'WOULD KILL YOU');
  for (const w of ex.worsened || []) add(w.by, 'worse', isPick ? 'MADE IT WORSE' : 'MAKES IT WORSE');
  for (const s of ex.saved || []) {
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
    const worse = (ex.worsened || []).filter(w => w.danger === ex.killedBy).map(w => what(byId.get(w.by)));
    return `What killed you: ${what(byId.get(ex.killedBy))}${worse.length ? `, made worse by ${list([...new Set(worse)])}` : ''}.`;
  }
  // A save with no known fact behind it (by: null) still counts, but names nothing.
  const savers = [...new Set((ex.saved || []).filter(s => s.by).map(s => what(byId.get(s.by))))];
  if (!savers.length && (ex.saved || []).length) return 'Something here kept the danger off you.';
  if (savers.length) return `What saved you: ${list(savers)}.`;
  const friends = (ex.bonds || []).filter(b => b.way === 'friend');
  if (friends.length) return `You made a friend of ${list(friends.map(b => what(byId.get(b.creature))))}.`;
  if (ex.luck) return null;   // the luck line says it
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
