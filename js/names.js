// Planet names: Brightwell-branded estates for company worlds, otherwise alien syllables.
export function makeName(rng, tags, names) {
  if (tags.includes('brightwell') && rng.chance(0.7)) {
    const base = rng.pick(names.brand);
    return rng.chance(0.5) ? `${base} (Lot ${rng.int(2, 99)})` : base;
  }
  const n = rng.int(2, 3);
  let s = '';
  for (let i = 0; i < n; i++) s += i === 0 ? rng.pick(names.start) : rng.pick(names.mid);
  if (rng.chance(0.5)) s += rng.pick(names.end);
  s = s.charAt(0).toUpperCase() + s.slice(1);
  const suffixRoll = rng.next();
  if (suffixRoll < 0.25) s += `-${rng.int(2, 19)}`;
  else if (suffixRoll < 0.35) s += ` ${rng.pick(names.roman)}`;
  else if (suffixRoll < 0.42) s += ` ${rng.pick(names.epithet)}`;
  return s;
}
