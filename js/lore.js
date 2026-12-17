// Codex unlocks. A fragment's lore link is either a codex entry id, or
// '#threadId' meaning "the next locked entry of that thread".

export function resolveLoreUnlocks(planets, unlocked, codex) {
  const have = new Set(unlocked);
  const byId = new Map(codex.map(e => [e.id, e]));
  const out = [];
  const grant = id => { have.add(id); out.push(id); };
  for (const p of planets) {
    for (const link of p.loreIds || []) {
      if (link.startsWith('#')) {
        const thread = link.slice(1);
        const next = codex.filter(e => e.thread === thread).sort((a, b) => a.order - b.order).find(e => !have.has(e.id));
        if (next) grant(next.id);
      } else if (byId.has(link) && !have.has(link)) {
        grant(link);
      }
    }
  }
  return out;
}
