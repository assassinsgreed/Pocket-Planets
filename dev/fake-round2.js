// Dev only (not deployed): adds round 2's engine fields to a round that lacks them, so the
// UI for danger colours, signs, "why it happened" and modifiers can be seen before the
// engine provides them. Loaded by app.js with ?fake=1 on localhost. Fields the engine
// already set are left alone.
import { CONTENT } from '../js/content/index.js';
import { aggravation } from '../js/fate.js';

const all = () => [...CONTENT.worlds, ...CONTENT.skies, ...CONTENT.quirks, ...CONTENT.life, ...CONTENT.twists];
const MOD = { id: 'solar-max', title: 'Solar Maximum', text: 'The local suns are at their busiest. Storm skies turn up far more often today.' };

export function decorate(round) {
  const byId = new Map(all().map(f => [f.id, f]));
  for (const p of round.planets) {
    if (!('modifier' in p)) p.modifier = MOD;
    const frags = p.fragments.map(id => byId.get(id)).filter(Boolean);
    if (!p.lines.some(l => l.danger)) for (const l of p.lines) {
      const f = byId.get(l.id);
      if (f && (f.dooms || f.danger === 'lethal')) l.danger = 'lethal';
      else if (f && f.danger) l.danger = 'harsh';
    }
    if (p.twist && !p.lines.some(l => l.kind === 'clue')) {
      const at = p.lines.findIndex(l => l.kind === 'twist');
      p.lines.splice(at, 0, { id: `${p.twist}:clue`, kind: 'clue', text: 'The survey drone came back from here with its camera taped over.' });
    }
    if (!p.fate.explain) {
      const tagsOf = id => (byId.get(id)?.tags) || [];
      const saved = [], worsened = [];
      for (const f of frags) {
        if (!(f.danger || f.dooms)) continue;
        const by = (f.counters || []).map(t => p.lines.find(l => l.id !== f.id && tagsOf(l.id).includes(t))).find(Boolean);
        if (by) saved.push({ danger: f.id, by: by.id });
        const agg = aggravation(f, frags);
        if (agg) worsened.push({ danger: f.id, by: agg.by.id });
      }
      const killer = byId.get(p.fate.causeId);
      const luck = !p.fate.survived && killer && killer.danger === 'harsh' && !worsened.some(w => w.danger === killer.id) ? 'unlucky'
        : p.fate.survived && frags.filter(f => f.danger === 'harsh' && !saved.some(s => s.danger === f.id)).length === 1 ? 'lucky' : null;
      p.fate.explain = { killedBy: p.fate.causeId || null, worsened, saved, luck };
    }
  }
  return round;
}
