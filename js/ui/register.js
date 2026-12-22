// The Incident Register tab of the album: every way you have died, grouped by what did it.
import { h, fold } from './dom.js';
import { fmtDate } from '../album.js';
import { incidentNo } from '../register.js';
import { CONTENT } from '../content/index.js';

// Which class died, when the death came with a surveyor.
const asClass = id => { const c = id && CONTENT.surveyors.classes.find(x => x.id === id); return c ? ` · as the ${c.name}` : ''; };

/**
 * Draws a register grouped by groupRegister (js/register.js). `highlight`: the id of a
 * just-recorded incident, starred like a new Codex entry.
 * @returns {HTMLElement}
 */
export function renderRegister(grouped, { highlight = null } = {}) {
  const entry = e => h('div', { class: `incident${e.id === highlight ? ' new' : ''}` },
    h('div', { class: 't' },
      h('span', {}, `${e.id === highlight ? '★ ' : ''}${incidentNo(e.num)} · Day ${e.day} · ${e.name}`),
      e.count > 1 ? h('span', { class: 'times' }, `×${e.count}`) : null),
    h('div', { class: 'x' }, e.text),
    h('div', { class: 'd' }, `${fmtDate(e.date)}${asClass(e.as)}`));
  // What you haven't died of yet: one row per group, locked like the Codex's unread entries.
  const locked = n => h('div', { class: 'incident locked' },
    h('div', { class: 't' }, h('span', {}, '???'), h('span', { class: 'times' }, `×${n}`), h('span', { class: 'sr' }, ` (${n} unrecorded)`)),
    '▒▒▒▒ ▒▒▒ ▒▒▒▒▒▒ ▒▒');
  return h('div', { class: 'register' },
    h('h2', {}, `INCIDENT REGISTER · ${grouped.found}/${grouped.total}`),
    h('p', {}, grouped.found ? 'Every way you have died, daily or endless, newest first. Brightwell keeps the paperwork.'
      : 'Nothing recorded yet. Die somewhere new and Brightwell will file the paperwork.'),
    // Folded shut, except the group holding a just-recorded incident (opened from its toast).
    ...grouped.groups.map(g => {
      const hot = !!highlight && g.entries.some(e => e.id === highlight);
      return fold(`${g.label} `,`${g.found}/${g.total}`, { open: hot, mark: hot },
      ...g.entries.map(entry),
      g.total > g.found ? locked(g.total - g.found) : null);
    }));
}
