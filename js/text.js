// Template filling for fragment text: {n} {m} seeded numbers, {name}, {stars} (PIP's rating), {colour}.
const COLOURS = ['teal', 'bruise-purple', 'salmon', 'chartreuse', 'ochre', 'cobalt', 'rust', 'milk-white', 'mauve', 'sodium-orange'];

export function fillTemplate(text, rng, ctx = {}, frag = {}) {
  return text.replace(/\{(\w+)\}/g, (whole, key) => {
    if (key === 'n' && frag.n) return String(rng.int(frag.n[0], frag.n[1]));
    if (key === 'm' && frag.m) return String(rng.int(frag.m[0], frag.m[1]));
    if (key === 'name' && ctx.name) return ctx.name;
    if (key === 'stars' && ctx.stars) return String(ctx.stars);
    if (key === 'colour' || key === 'color') return rng.pick(COLOURS);
    return whole;
  });
}
