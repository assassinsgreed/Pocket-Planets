// Planet names: Brightwell-branded estates for company worlds, surveyor nicknames drawn
// from what a world is like, and otherwise alien names built from pronounceable syllables.

const VOWEL = /[aeiouy]$/;
const consonantsAt = (s, end) => (end ? s.match(/[^aeiouy]*$/) : s.match(/^[^aeiouy]*/))[0].length;

// Two or three syllables, each onset + vowel + coda. A syllable never starts with a vowel
// after a vowel, joins never pile up more than three consonants, and the name ends on a
// vowel or a soft final consonant.
function syllables(rng, sy) {
  const count = rng.chance(0.7) ? 2 : 3;
  let s = '';
  for (let i = 0; i < count; i++) {
    const last = i === count - 1;
    let onset = i === 0 ? rng.pick(sy.firstOnset) : rng.pick(sy.onset);
    if (i > 0 && onset === '' && VOWEL.test(s)) onset = rng.pick(sy.onset.filter(Boolean));
    if (i > 0 && consonantsAt(s, true) + onset.length > 3) onset = rng.pick(sy.onset.filter(o => o.length === 1));
    const coda = last ? rng.pick(sy.finalCoda) : rng.pick(sy.coda);
    s += onset + rng.pick(sy.vowel) + coda;
  }
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// Long names with several vowel pairs read as a blob of letters: keep the first that is short.
function alienName(rng, sy) {
  let s;
  for (let i = 0; i < 6; i++) {
    s = syllables(rng, sy);
    if (s.length <= 8 && (s.match(/[aeiouy]{2}/gi) || []).length <= 1) break;
  }
  return s;
}

export function makeName(rng, tags, names, { numerals = false } = {}) {
  if (tags.includes('brightwell') && rng.chance(0.7)) {
    const base = rng.pick(names.brand);
    return rng.chance(0.5) ? `${base} (Lot ${rng.int(2, 99)})` : base;
  }
  // Surveyor nicknames: what the place is like, as a place name ("Cinder Reach").
  const themes = Object.keys(names.byTag).filter(t => tags.includes(t));
  // Abstract worlds always take one: their shape is the most remarkable thing about them.
  if (themes.length && (tags.includes('abstract') || rng.chance(0.3))) {
    const word = rng.pick(names.byTag[rng.pick(themes)]);
    const form = rng.pick(names.forms);
    return form.replace('{w}', word).replace('{p}', rng.pick(names.place.filter(p => p !== word)));
  }
  // A bare name reads as a place; numbers and numerals read as a catalogue entry, so a
  // numeral is a rare exception ("Vessa IV"), never the pattern. Older rounds have none.
  const s = alienName(rng, names.syllables);
  if (rng.chance(0.12)) return `${s} ${rng.pick(names.epithet)}`;
  return numerals && rng.chance(0.06) ? `${s} ${rng.pick(names.roman)}` : s;
}
