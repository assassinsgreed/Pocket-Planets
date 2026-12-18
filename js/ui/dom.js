// Minimal DOM helpers. Text always goes in as text nodes (never innerHTML).
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

export function clear(el) { while (el.firstChild) el.firstChild.remove(); return el; }

/** The page scrolls in #scroller, under the frozen header (the window itself, without one). */
export function scroller() { return document.getElementById('scroller'); }
export function scrollPageTop() { (scroller() || window).scrollTo({ top: 0 }); }

/** A ✕ that closes `modal`; put it first in a dialog's panel, where it stays in the top corner as the panel scrolls. */
export function closeX(modal) {
  return h('button', { type: 'button', class: 'modal-close', 'aria-label': 'Close', onclick: () => modal.close() }, '✕');
}

/**
 * A collapsible section: `<details>` whose summary is an h3 of `title` and `count`.
 * `mark` adds a ★ to the summary, for a section holding something new.
 */
export function fold(title, count, { open = false, mark = false } = {}, ...children) {
  return h('details', { class: 'codex-thread', open },
    h('summary', {}, h('h3', {}, h('span', {}, `${mark ? '★ ' : ''}${title}`), h('span', {}, count))),
    ...children);
}
