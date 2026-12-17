// Keyboard rules, kept free of the DOM's state so they can be tested.

const plain = e => !e.ctrlKey && !e.metaKey && !e.altKey;

/** The planet slot (0–3) a key jumps to on the pick screen, or null. */
export function slotForKey(e) {
  if (!plain(e) || !/^[1-4]$/.test(e.key)) return null;
  return +e.key - 1;
}

/** Space or Enter, without modifiers: moves the diary on. */
export function isAdvanceKey(e) {
  return plain(e) && (e.key === ' ' || e.key === 'Enter' || e.key === 'Spacebar');
}

/** Controls that act on Space/Enter themselves, or take typing: global keys leave them alone. */
export function ownsKeys(target) {
  if (!target || !target.closest) return false;
  return !!target.closest('button, a[href], input, textarea, select, summary, [contenteditable=""], [contenteditable="true"]');
}

/** Fields you type into: no single-key shortcut fires while one has focus. */
export function isTyping(target) {
  return !!(target && target.closest && target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
}
