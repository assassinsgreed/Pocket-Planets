// Planet-wide theme rules. If a planet has any `when` tag, no fragment carrying a
// `forbid` tag may join it (and vice versa). Fragments describe what they are with
// trait tags; these rules keep whole classes of combination coherent.
//
// Trait tags used by fragments:
//   aquatic   lives in / needs open liquid water      airborne  flies or floats in air
//   weather   wind, rain, fog, sound in air           plants    vegetation of any kind
//   ice, snow frozen water features                   heat      fire, magma, volcanoes
//   ground    needs solid ground (digging, walking herds, mountains)
//   desert    dunes, dust, dry ground                 tropical  lush, humid, warm
export const RULES = [
  { when: ['vacuum'], forbid: ['airborne', 'weather', 'rain', 'plants', 'aquatic', 'ocean', 'water', 'forest', 'storms'] },
  { when: ['scorching', 'lava', 'volcanic'], forbid: ['ice', 'snow', 'aquatic', 'plants', 'rain', 'frozen', 'forest', 'ocean', 'tropical'] },
  { when: ['hot'], forbid: ['ice', 'snow', 'frozen'] },
  { when: ['frozen'], forbid: ['tropical', 'aquatic', 'rain', 'heat-loving', 'desert'] },
  { when: ['gas'], forbid: ['ground', 'aquatic', 'caves', 'desert'] },
  { when: ['ocean'], forbid: ['desert', 'sand', 'salt'] },
  { when: ['desert', 'sand', 'salt'], forbid: ['aquatic', 'tropical', 'swamp'] },
  { when: ['toxic'], forbid: ['tropical'] },
  { when: ['tidally-locked'], forbid: ['day-cycle'] },
];
