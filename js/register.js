// The Incident Register: every way you have died. Its catalogue is every fragment that
// can kill you, counted from the content, so new content raises the total by itself.
// What you have recorded lives in the store (pp.register, keyed by the killer's id).
import { CONTENT } from './content/index.js';

/** [kind, group label, CONTENT key], in the order the register shows them. */
export const KINDS = [
  ['world', 'WORLDS', 'worlds'], ['sky', 'SKIES', 'skies'], ['quirk', 'QUIRKS', 'quirks'],
  ['life', 'LIFEFORMS', 'life'], ['twist', 'TWISTS', 'twists'],
];

// An either-way creature can kill you too, when it turns foe.
const kills = f => f.danger === 'harsh' || f.danger === 'lethal' || !!f.dooms || !!f.bond;

/** Every fragment that can kill you: { id, kind, num }, num being its incident number from 1. */
export function killers(content = CONTENT) {
  const out = [];
  // Rare worlds' fixed world, sky and twist sit outside the pools, filed under their kind.
  const rare = { worlds: 'world', skies: 'sky', twists: 'twist' };
  for (const [kind, , key] of KINDS) {
    const core = rare[key] ? (content.rares || []).map(r => r[rare[key]]) : [];
    for (const f of [...(content[key] || []), ...core]) if (kills(f)) out.push({ id: f.id, kind, num: out.length + 1 });
  }
  return out;
}

/** "#031" for incident 31. */
export const incidentNo = num => `#${String(num).padStart(3, '0')}`;

/**
 * A register record grouped for display. Entries are newest first; ids no longer in the
 * content are left out, and not counted.
 */
export function groupRegister(record, content = CONTENT) {
  const all = killers(content);
  const groups = KINDS.map(([kind, label]) => {
    const mine = all.filter(k => k.kind === kind);
    const entries = mine.filter(k => record[k.id]).map(k => ({ id: k.id, num: k.num, ...record[k.id] }))
      .sort((a, b) => b.seq - a.seq);
    return { kind, label, found: entries.length, total: mine.length, entries };
  });
  return { found: groups.reduce((n, g) => n + g.found, 0), total: all.length, groups };
}
