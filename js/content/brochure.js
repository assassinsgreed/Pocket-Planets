// Brightwell's sales copy and PIP's ratings. Shown only after the pick.
export const BROCHURE = {
  openers: [
    'Welcome to {name}!',
    'Introducing {name}: your new forever(ish) home!',
    '{name}, now accepting surveyors!',
    'Brightwell is proud to present {name}.',
    'Tired of Earth? Try {name}!',
    'Only a few lots left on {name}!',
    'Discover {name}, a Brightwell Certified Destination™.',
    "{name}: it's not for everyone, and that's the point.",
    'Picture yourself on {name}.',
    '{name} is calling. Will you answer?',
  ],
  closers: [
    'Pets welcome.',
    'Waivers available at the gate.',
    'Terms and conditions apply.',
    'Some assembly required.',
    'Results may vary.',
    'Ask about our survivor discount!',
    'No refunds after landing.',
    'Brightwell: brave is a lifestyle.',
    'Your next of kin will be told all about your exciting move.',
    "Satisfaction guaranteed, or your next of kin's money back.",
    'Hurry: prices rise with the tide!',
    'Brightwell. Every world is home.',
  ],
  pip: [
    'cozy!', 'very scenic!! :)', 'would survey again!', 'great for families',
    'atmosphere: present (probably)', 'survey drone did not return, assuming it liked it here',
    '10/10 sunsets', 'no hazards detected (sensors offline)', 'mostly harmless!', 'ideal starter world',
    "PIP's personal favourite!", 'lively wildlife!', 'quiet neighbourhood', 'smells nice (unverified)',
    'I rate this planet: yes', "error: rating not found, defaulting to 'delightful'",
    'it waved at me', 'big sky, big dreams', 'good vibes (measured)', 'ask me again in a year!',
  ],
};

export const NAMES = {
  brand: [
    'Sunnyside Acres', 'New Kettering Estates', 'Brightwell Meadows', 'Pleasant Vale', 'Harmony Heights',
    'Lakeview (No Lake)', 'Golden Promise', 'Fresh Start Gardens', 'Serenity Plots', 'Opportunity Ridge',
    'Homestead Prime', 'Bluebell Commons', 'Restful Pines', 'Second Chance Park',
  ],
  syllables: {
    firstOnset: ['', '', 'b', 'c', 'd', 'dr', 'f', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 'sh', 't', 'th', 'tr', 'v', 'z', 'x'],
    onset: ['', 'b', 'd', 'l', 'm', 'n', 'r', 's', 'v', 'th', 'k', 'ph', 'str', 'z', 'sh'],
    vowel: ['a', 'a', 'e', 'e', 'i', 'o', 'o', 'u', 'ae', 'ia', 'io', 'y'],
    coda: ['', '', '', 'n', 'r', 'l', 's', 'th'],
    finalCoda: ['', '', 'n', 'r', 's', 'l', 'x', 'th', 'm'],
  },
  roman: ['II', 'III', 'IV', 'VI', 'IX', 'XII'],
  epithet: ['Prime', 'Minor', 'Major', 'Deep', 'Hollow', 'Far', 'Lesser'],
  // Nicknames from a planet's tags: "{w} {p}" gives "Cinder Reach".
  forms: ['{w} {p}', '{w} {p}', 'Port {w}', 'Old {w}', '{w}home'],
  place: ['Reach', 'Hollow', 'Landing', 'Rest', 'Drift', 'Haven', 'Fold', 'Crossing', 'Point', 'Watch', 'End', 'Halt'],
  byTag: {
    lava: ['Cinder', 'Ember', 'Kiln', 'Hob'], volcanic: ['Ash', 'Cinder', 'Smoke'], scorching: ['Kiln', 'Glare'],
    frozen: ['Rime', 'Frost', 'Hoar'], ice: ['Rime', 'Glass', 'Frost'], snow: ['Flurry', 'Snowdrop', 'Powder'],
    ocean: ['Brine', 'Tide', 'Swell'], islands: ['Shoal', 'Atoll', 'Spray'], reef: ['Coral', 'Shoal'], swamp: ['Bog', 'Mire', 'Reed'],
    gas: ['Gale', 'Squall', 'Vapour'], storms: ['Thunder', 'Squall'],
    crystal: ['Prism', 'Glint', 'Shard'], mirror: ['Glint', 'Silver'], metal: ['Rust', 'Iron', 'Penny'], salt: ['Salt', 'Brine'],
    forest: ['Bramble', 'Thicket', 'Bough'], fungal: ['Spore', 'Puffball', 'Gill'], garden: ['Bloom', 'Orchard'],
    desert: ['Dune', 'Ochre', 'Dust'], sand: ['Dune', 'Grit'], canyons: ['Scarp', 'Gorge'], highlands: ['Cairn', 'Tor'],
    bones: ['Rib', 'Marrow', 'Ossery'], tenants: ['Vault', 'Lantern'], 'tidally-locked': ['Dusk', 'Gloaming', 'Twilight'],
  },
};
