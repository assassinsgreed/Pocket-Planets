// The Help pages, also shown as the first-visit welcome. One page per topic; the
// modal in app.js pages through them.
import { h } from './dom.js';

const b = text => h('b', {}, text);
// A sample fact, marked up like the pick cards' (so it takes the same colours).
const fact = (cls, kind, text, ...chips) => h('li', { class: cls }, h('span', { class: 'kind' }, kind),
  h('span', { class: 'ft' }, text, ...chips.map(([c, t]) => h('span', { class: `why why-${c}` }, t))));

/**
 * [{ title, body: Node[] }], in order. The last page, About, shows the credits and the version
 * (on phones the footer that holds them is hidden).
 * @param {{ credits?: string, version?: string }} [about]
 */
export function helpPages(about = {}) {
  return [
    {
      title: 'Welcome, surveyor!',
      body: [
        h('p', {}, 'Brightwell Interstellar is surveying planets for future settlers, and it pays people to test them the only way that counts: ',
          b('by living on one for a year'), '. Every day you are offered ', b('four new planets'), '. Everyone who plays that day gets the same four.'),
        h('ol', {},
          h('li', {}, b('Read the brochures. '), 'Each planet lists its temperature, gravity, day length and a few notable facts.'),
          h('li', {}, b('Pick one. '), 'You get a single choice per day, and there are no refunds after landing.'),
          h('li', {}, b('Live through the year. '), 'Read your diary one entry at a time and find out whether you made it.'),
          h('li', {}, b('Compare. '), 'See how the other three planets would have gone, then share your result and build a streak.')),
        h('p', { class: 'dim' }, 'The next pages explain how to read a planet. New planets arrive at midnight.'),
      ],
    },
    {
      title: 'Reading a planet',
      body: [
        h('p', {}, 'The card lists what Brightwell knows. ', b('Colours'), ' tell you how bad a fact is:'),
        h('ul', { class: 'facts sample' },
          fact('world', 'WORLD', 'Plain facts are white. Most are harmless.'),
          fact('quirk danger-harsh', 'QUIRK', 'Gold facts are dangerous. You can get through one, with luck.'),
          fact('life danger-lethal', 'LIFE', 'Red facts are deadly, unless something else on the planet counters them.'),
          fact('clue', 'SIGN', 'A sign is something odd you can spot before landing. It hints at a hidden twist.')),
        h('p', {}, 'Two dangers together are worse than one.'),
        h('p', {}, 'The ', b('map'), ' shows the four planets circling their sun, hottest nearest. Tap or click a planet to see its card ',
          '(on phones it slides up from the bottom), then ', b('Live here'), ' picks it. Drag the map to turn and tip the system. ',
          'On a keyboard, ', b('1–4'), ' or the arrows choose a planet and ', b('Enter'), ' picks it.'),
        h('p', {}, b('List'), ' (the Map | List switch above the map) lays all four cards out at once: a 2×2 grid, or on phones a row you swipe sideways, with ',
          b('I–IV'), ' tabs.'),
      ],
    },
    {
      title: 'How the year goes',
      body: [
        h('p', {}, 'The card shows every danger, but not every fact. Some harmless quirks only turn up in your diary, and are listed as ',
          b('FOUND'), ' afterwards. A ', b('twist'), ' stays hidden until you land, but it often leaves a sign.'),
        h('p', {}, 'Facts work together. Caves can shelter you from storms; friendly locals can keep the beasts off. Other facts make a danger worse. ',
          'Once the year is over, every planet shows what did what:'),
        h('ul', { class: 'facts sample' },
          fact('life danger-lethal', 'LIFE', 'Packs of glass wolves hunt at dusk.', ['countered', 'COUNTERED']),
          fact('quirk', 'QUIRK', 'The canyon walls are riddled with dry caves.', ['saved', 'SAVED YOU']),
          fact('sky danger-harsh', 'SKY', 'Thunderstorms roll in every evening.', ['worse', 'MADE IT WORSE'])),
        h('p', {}, 'Some creatures could go either way. The rest of the planet decides: they warm to some things and take against others, ',
          'and a friend will step in when you need one. Afterwards the planet shows what ', b('WON IT OVER'), ' or ', b('PUT IT OFF'), '.'),
        h('p', {}, 'Tap the diary, or press ', b('Space'), ', to read the next entry. ', b('Prev'), ' (or ', b('←'), ') turns back a page.'),
      ],
    },
    {
      title: "PIP's blind spot",
      body: [
        h('p', {}, b('PIP'), ', the survey AI, rates every planet with stars, with a comment underneath. PIP is a geology AI: it reads the rock, the sky and the weather, and it is usually right.'),
        h('p', { class: 'callout' }, 'PIP ignores lifeforms completely. If a planet has a LIFE line, judge that part yourself.'),
        h('p', {}, 'Five stars from PIP and a red LIFE line is a planet PIP would love and you might not.'),
      ],
    },
    {
      title: 'Your surveyor',
      body: [
        h('p', {}, 'Every day Brightwell sends ', b('one surveyor'), ', the same for everyone that day: a ', b('class'), ' (Botanist, Diver, Field Medic and more) and a few ', b('traits'), '.'),
        h('ul', {},
          h('li', {}, b('Traits '), 'change how some dangers go. A ', b('+'), ' trait keeps a kind of danger off you; a ', b('-'), ' trait makes one worse. A few change your luck.'),
          h('li', {}, 'Tap a trait to read what it does. The planets never change: only how your surveyor gets on with them.'),
          h('li', {}, 'Each class does best on its own kind of world: a Botanist among the plants, a Diver at sea.')),
        h('p', {}, 'Afterwards, the planet shows when a trait made the difference, and the diary may be in your surveyor\'s own words.'),
        h('p', {}, b('Endless'), ' keeps one surveyor until they die. Their extra traits show as ', b('???'), ' until the first time they matter. ',
          'Then Brightwell sends someone new, and the old one goes in the ', b('Crew'), ' memorial in Records.'),
      ],
    },
    {
      title: 'Daily modifiers',
      body: [
        h('p', {}, 'On about a third of days (and endless rounds), something in the sector changes. A ', b('modifier'), ' banner says what:'),
        h('div', { class: 'modifier' }, h('span', { class: 'mt' }, 'Solar Maximum'), ' ', h('span', { class: 'mx' }, 'The local suns are at their busiest. Expect stormier skies.')),
        h('p', {}, 'A modifier changes what turns up, or the odds. It is the same for everyone that day, and every day still has a planet you can survive.'),
      ],
    },
    {
      title: 'Records',
      body: [
        h('p', {}, b('Records'), ' keeps everything you have found. Only your own picks count, daily or endless, whether you lived or died.'),
        h('ul', {},
          h('li', {}, b('Planets: '), 'your last 20 picks, each with its year, and a count of every planet you have played.'),
          h('li', {}, b('Incidents: '), 'the Incident Register, every way you have died so far.'),
          h('li', {}, b('Codex: '), 'lore from the planets you pick. Each story unlocks in order, and the Codex hints at where its next entry turns up.'),
          h('li', {}, b('Crew: '), 'the endless surveyors you have lost.')),
        h('p', {}, 'Anything new pops up as a toast. Tap it to see what you found.'),
        h('p', {}, 'Want more after your daily pick? Switch the header from ', b('Daily'), ' to ', b('Endless'), ': round after round of new planets, ',
          'the same sequence for everyone that day. It keeps its own score, this run and your best, and the run ends at midnight.'),
        h('p', {}, b('Options'), ' turns the effects (', b('FX'), ') off: no motion, CRT fuzz or sound. It can also mute just the sound, and install the game as an app where your browser offers it.'),
      ],
    },
    {
      title: 'About',
      body: [
        h('p', {}, 'Pocket Planets: four planets a day. Pick one. Survive a year.'),
        about.credits ? h('p', { class: 'dim' }, about.credits.replace(/\s+/g, ' ').trim()) : null,
        about.version ? h('p', { class: 'dim' }, `Version ${about.version.replace(/^[\s·]+/, '').trim()}`) : null,
      ].filter(Boolean),
    },
  ];
}
