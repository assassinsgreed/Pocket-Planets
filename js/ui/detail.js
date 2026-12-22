// How a planet is shown, shared by the pick cards, the reveal's tabs and the Records' planet
// page: PIP's rating, the stats line, the facts with their chips, and the full planet detail.
// The detail takes a small normalised view (planetView for a live planet, entryView for an
// album snapshot), so a planet looks the same on the reveal and in the Records.
import { h } from './dom.js';
import { explainChips, luckLine } from './explain.js';
import { rareBadge, rareTitle } from './rare.js';

export const KIND = { world: 'WORLD', sky: 'SKY', quirk: 'QUIRK', life: 'LIFE', twist: 'TWIST', found: 'FOUND', clue: 'SIGN' };
export const DANGER = { harsh: 'dangerous', lethal: 'deadly' };

/** The stats line, each stat kept on one line (the line breaks between them); null without stats. */
export function fmtStats(stats) {
  const s = stats;
  if (!s || s.tempC == null) return null;
  const parts = [`${s.tempC} °C`, `${s.gravity} g`, `DAY ${s.dayHours == null ? 'NEVER ENDS' : s.dayHours + ' H'}`];
  return parts.flatMap((t, i) => [i ? ' · ' : null, h('span', { class: 'nowrap' }, t)]).filter(Boolean);
}

/** PIP's rating, ★★★☆☆. */
export const starText = n => `${'★'.repeat(n)}${'☆'.repeat(5 - n)}`;

/** PIP's verdict: the stars on one line, the comment under them. Null without a rating. */
export function pipBlock(pip) {
  if (!pip || typeof pip.stars !== 'number') return null;
  return h('div', { class: 'pip' },
    h('div', { class: 'stars', 'aria-label': `PIP rating ${pip.stars} of 5` }, starText(pip.stars)),
    pip.comment ? h('div', { class: 'comment' }, `PIP: "${pip.comment}"`) : null);
}

/**
 * A planet's facts as plain items: [{ id, kind, text, danger?, chips: [{ kind, text }] }].
 * Before landing (twist: false) the twist and the hidden quirks stay secret: they come out
 * in the diary. Afterwards a hidden quirk is listed as something you found.
 * @param {Map} [chips] from explainChips
 */
export function factItems(p, { twist = true, chips = null } = {}) {
  return p.lines.filter(l => twist || (l.kind !== 'twist' && !l.hidden)).map(l => {
    const f = { id: l.id, kind: l.hidden ? 'found' : l.kind, text: l.text, chips: (chips && chips.get(l.id)) || [] };
    if (l.danger) f.danger = l.danger;
    return f;
  });
}

/**
 * The facts list. A dangerous fact is coloured like the diary's warnings (harsh) or its
 * deaths (lethal), with the danger spelt out for screen readers; chips say what each did.
 */
export function facts(items) {
  return h('ul', { class: 'facts' }, items.map(f => {
    const danger = DANGER[f.danger] ? `danger-${f.danger}` : '';
    return h('li', { class: `${f.kind} ${danger}`.trim() }, h('span', { class: 'kind' }, KIND[f.kind] || String(f.kind).toUpperCase()),
      h('span', { class: 'ft' }, f.text,
        DANGER[f.danger] ? h('span', { class: 'sr' }, ` (${DANGER[f.danger]})`) : null,
        ...(f.chips || []).map(c => h('span', { class: `why why-${c.kind}` }, c.text))));
  }));
}

/** The "your pick" mark: a planted flag (★ is PIP's, the modifiers' and new things'). */
// label: null for a flag beside words that already say it.
export const pickFlag = (label = 'your pick') => (label
  ? h('span', { class: 'px px-flag', role: 'img', title: 'Your pick', 'aria-label': label })
  : h('span', { class: 'px px-flag', 'aria-hidden': 'true' }));

/**
 * An unlock toast's words, the three in parallel: 'rare' → NEW RARE WORLD REGISTERED;
 * 'codex' with the new entries' titles → NEW CODEX ENTRY: <title>, or N NEW CODEX ENTRIES;
 * 'incident' with its number (incidentNo) → NEW INCIDENT REGISTERED: #007; 'trait' with its name → LEARNED: HAY FEVER.
 */
export function unlockLabel(kind, what) {
  if (kind === 'rare') return 'NEW RARE WORLD REGISTERED';
  if (kind === 'codex') return what.length === 1 ? `NEW CODEX ENTRY: ${what[0]}` : `${what.length} NEW CODEX ENTRIES`;
  if (kind === 'incident') return `NEW INCIDENT REGISTERED: ${what}`;
  if (kind === 'trait') return `LEARNED: ${String(what).toUpperCase()}`;
  return '';
}

/** The heading over a planet's year. */
export const yearHeading = (isPick, survived) => (isPick ? 'YOUR YEAR'
  : `IF YOU HAD PICKED THIS: ${survived ? 'YOU WOULD SURVIVE' : 'YOU WOULD DIE'}`);

/**
 * The detail view's input, from a live planet on the reveal.
 * @param {object} p a planet with its fate
 * @param {{isPick: boolean, label?: string}} o label: the name line (default the name)
 */
// traitName: names the surveyor's traits on the chips (endless hides the ones not yet learned).
export function planetView(p, { isPick, label = p.name, traitName = undefined }) {
  return {
    name: p.name, label, rare: p.rare || null, isPick, survived: !!p.fate.survived,
    pip: p.pip || null, brochure: p.brochure || null, stats: p.stats || null,
    // Your own pick's luck is said with the verdict; another planet's goes under its stats.
    luck: isPick ? null : luckLine(p, false),
    facts: factItems(p, { chips: explainChips(p, isPick, traitName ? { traitName } : {}) }),
    log: p.fate.log || [],
  };
}

/** The detail view's input, from an album snapshot (js/album.js). Older ones lack PIP, the brochure and chips. */
export function entryView(e) {
  return {
    name: e.name, label: e.name, rare: e.rare || null, isPick: true, survived: !!e.survived,
    pip: e.pip || null, brochure: e.brochure || null, stats: e.stats || null, luck: null,
    facts: (e.facts || []).map(f => ({ ...f, chips: f.chips || [] })),
    log: e.log || [],
  };
}

/**
 * A planet in full: picture; rare badge, name, rare title; `extra` (the Records' date and
 * verdict); PIP; the brochure; stats; luck; facts with chips; and its year.
 * @param {ReturnType<typeof planetView>} v
 * @param {{canvas: () => HTMLCanvasElement, extra?: Node[], writeBrochure?: (el: HTMLElement, text: string) => void}} o
 *   canvas: makes the picture (the reveal's live WebGL planet, the Records' still soft render);
 *   writeBrochure: fills the brochure (the reveal types it out)
 */
export function planetDetail(v, { canvas, extra = [], writeBrochure = (el, t) => { el.textContent = t; } }) {
  const brochure = v.brochure ? h('div', { class: 'brochure' }) : null;
  const luck = v.luck ? h('div', { class: 'why-sum small' }, v.luck) : null;
  const el = h('div', { class: 'detail' },
    h('div', {}, canvas()),
    h('div', {},
      v.rare ? rareBadge() : null,
      h('div', { class: 'name' }, v.label),
      v.rare ? rareTitle(v.rare) : null,
      ...extra,
      pipBlock(v.pip),
      brochure,
      v.stats && fmtStats(v.stats) ? h('div', { class: 'statsline' }, fmtStats(v.stats)) : null,
      luck,
      facts(v.facts),
      h('h3', { class: `log-head ${v.survived ? 'alive' : 'dead'}` }, yearHeading(v.isPick, v.survived)),
      h('ol', { class: 'log' }, v.log.map(e => h('li', { class: e.tone },
        h('span', { class: 'day' }, `DAY ${e.day}`), h('span', { class: 'text' }, e.text))))));
  if (brochure) writeBrochure(brochure, `BRIGHTWELL SAYS: ${v.brochure}`);
  return el;
}
