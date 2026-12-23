// Codex goals: for each story with a locked entry, a hint at where its next entry
// turns up, worked out from the content (which fragments link to the thread).

// Planet themes a hint can name, by the tags that mark them (a world's own tags, or
// what a fragment requires). Tags not listed here don't make a hint.
const THEMES = [
  ['volcanic', ['volcanic', 'lava'], 'volcanic worlds'],
  ['desert', ['desert', 'sand', 'salt'], 'desert worlds'],
  ['ocean', ['ocean'], 'ocean worlds'],
  ['forest', ['forest', 'swamp', 'garden', 'plants'], 'green worlds'],
  ['frozen', ['frozen'], 'frozen worlds'],
  ['gas', ['gas'], 'gas giants'],
  ['crystal', ['crystal', 'mirror', 'metal'], 'crystal and metal worlds'],
  ['fungal', ['fungal', 'organic'], 'fungal and living worlds'],
  ['tenants', ['tenants'], 'terraced Tenant worlds'],
  ['outpost', ['outpost'], 'Brightwell outposts'],
  ['ink', ['ink'], 'ink seas'],
  ['tech', ['tech', 'machine'], 'machine worlds'],
  ['ruins', ['ruins'], 'ruined worlds'],
  ['wreck', ['wreck'], 'wreck fields'],
  ['time', ['time', 'temporal'], 'worlds where time slips'],
  ['abstract', ['abstract', 'paper', 'mobius', 'railway', 'skyworld', 'cube', 'shell', 'ring', 'beetle', 'built', 'breathing', 'flat', 'puzzle', 'hulk', 'topiary', 'compass', 'carcass', 'cheese', 'flesh'], 'worlds that are not round'],
];
const KINDS = { worlds: 'world', skies: 'sky', quirks: 'quirk', life: 'life', twists: 'twist' };
const KIND_HINT = {
  twist: 'often comes out as a twist, after landing',
  life: 'often lives among the local wildlife',
  sky: 'often hangs in the sky',
  quirk: 'often turns up in a planet\'s quirks',
  world: 'is sometimes a whole world',
};

const themeOf = tags => THEMES.filter(([, ts]) => ts.some(t => tags.includes(t))).map(([id]) => id);
const listOf = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);

/** The hint for one thread: where its fragments live and what kind they mostly are. */
export function threadHint(threadId, content) {
  const frags = [];
  for (const [coll, kind] of Object.entries(KINDS)) {
    for (const f of content[coll] || []) if (f.lore === `#${threadId}` || (f.lore && f.lore.startsWith(`${threadId}-`))) frags.push({ f, kind });
  }
  if (!frags.length) return null;
  const places = new Map();
  const kinds = new Map();
  for (const { f, kind } of frags) {
    kinds.set(kind, (kinds.get(kind) || 0) + 1);
    const where = kind === 'world' ? themeOf(f.tags || []) : themeOf([...(f.requires || []), ...(f.requiresAny || [])]);
    for (const t of new Set(where)) places.set(t, (places.get(t) || 0) + 1);
  }
  const top = [...places].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
    .map(([id]) => THEMES.find(t => t[0] === id)[2]);
  const [kind] = [...kinds].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const parts = [];
  if (top.length) parts.push(`Look on ${listOf(top)}.`);
  parts.push(`It ${KIND_HINT[kind]}.`);
  return parts.join(' ');
}

/**
 * One goal per thread that still has a locked entry, in thread order:
 * { thread, title, known, next, got, total, hint }. `known` is false until you have
 * an entry of it (the Codex shows the title as ??? till then).
 */
export function codexGoals(content, unlocked) {
  const have = new Set(unlocked);
  const goals = [];
  for (const t of content.threads) {
    const entries = content.codex.filter(e => e.thread === t.id).sort((a, b) => a.order - b.order);
    const next = entries.find(e => !have.has(e.id));
    if (!next) continue;
    const got = entries.filter(e => have.has(e.id)).length;
    goals.push({ thread: t.id, title: t.title, known: got > 0, next: next.id, got, total: entries.length, hint: threadHint(t.id, content) });
  }
  return goals;
}
