// Starter content (replaced by the full library in Task 3).
export const CONTENT = {
  worlds: [
    { id: 'w-a', text: 'Dunes of {colour} glass.', tags: ['sand', 'hot'], temp: [30, 60], pitch: ['Beachfront everywhere!'], visual: { palette: ['#c96', '#a74', '#fd9'], pattern: 'bands' } },
    { id: 'w-b', text: 'An ocean with no floor.', tags: ['ocean'], temp: [5, 25], pitch: ['Endless views!'], visual: { palette: ['#136', '#258', '#4ad'], pattern: 'ocean' } },
    { id: 'w-c', text: 'Ice to the core.', tags: ['frozen'], temp: [-90, -30], pitch: ['Naturally chilled!'], visual: { palette: ['#9bd', '#cef', '#fff'], pattern: 'cracks' } },
    { id: 'w-d', text: 'Fungal crust.', tags: ['fungal'], temp: [10, 30], pitch: ['Soft underfoot!'], visual: { palette: ['#635', '#957', '#cb9'], pattern: 'spots' } },
    { id: 'w-e', text: 'Rocky plains.', tags: ['rock'], temp: [-10, 30], pitch: ['Solid ground!'], visual: { palette: ['#555', '#777', '#999'], pattern: 'craters' } },
  ],
  skies: [
    { id: 's-a', text: 'Breathable air that tastes of pennies.', tags: ['breathable'], pitch: ['Fresh air!'] },
    { id: 's-b', text: 'No air at all.', tags: ['vacuum'], danger: 'harsh', window: [100, 200], death: 'your suit gave up.', survive: 'your suit held.', counters: ['caves'] },
  ],
  quirks: [
    { id: 'q-a', text: 'Warm caves honeycomb the crust.', tags: ['caves'] },
    { id: 'q-b', text: 'Noon radiation sweeps the surface.', danger: 'lethal', window: [3, 20], death: 'the noon got you.', counters: ['caves'], survive: 'you lived in the caves.' },
    { id: 'q-c', text: 'Gravity is {n} times stronger at night.', n: [2, 4], danger: 'harsh', window: [40, 90], death: 'a bad night.' },
    { id: 'q-d', text: 'Shadows arrive a few seconds late.' },
    { id: 'q-e', text: 'The rain falls upward.', excludes: ['frozen'], tags: ['rain'] },
    { id: 'q-f', text: 'Everything hums.', lore: '#mystery' },
  ],
  life: [
    { id: 'l-a', text: 'Floating jellies graze the air.', danger: 'harsh', window: [120, 200], death: 'a jelly stung you.' },
    { id: 'l-b', text: 'A curious forest.' },
  ],
  twists: [
    { id: 't-a', text: 'A Driftfolk caravan takes you in.', saves: true, survive: 'the Driftfolk taught you everything.' },
    { id: 't-b', text: 'The moon is an egg.', dooms: true, window: [300, 340], death: 'it hatched.' },
  ],
  threads: [{ id: 'mystery', title: 'The Mystery' }],
  codex: [{ id: 'mystery-1', thread: 'mystery', order: 1, title: 'One', text: 'One.' }],
  names: { brand: ['Sunnyside Acres'], start: ['ve', 'ul', 'ka'], mid: ['ssa', 'ro', 'th'], end: ['is', 'on'], roman: ['II', 'IV'], epithet: ['Prime'] },
  brochure: { openers: ['Welcome to {name}!'], closers: ['Pets welcome.'], pip: ['cozy!'] },
};
