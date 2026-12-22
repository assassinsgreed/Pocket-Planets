// Lines that broke a lint rule before the rule existed. They are frozen: rewording a diary line
// changes the diary of every round it was told in, including days already played, so that is the
// user's call (ask). New content may not join this list; remove an id once its lines are fixed.
export const BASELINE = {
  'restates-card': [
    'l-cloud-squid', 'lbt-sparks', 'lg-grazers', 'lg-island-seeds', 'lh-moths', 'lo-hat-birds',
    'lo-lamp-moths', 'lo-polite-snails', 'lo-teacup-pigs', 'lr-moths', 'lu-risotto-grazers',
    'q-annual-thunder', 'q-billboard', 'q-bus-stop', 'q-carved-name', 'q-colonist-log',
    'q-crashed-drone', 'q-driftfolk-cache', 'q-driftfolk-camp', 'q-hermit', 'q-hollow-mountains',
    'q-humming-well', 'q-local-radio', 'q-mint-fog', 'q-mirage-city', 'q-night-glow',
    'q-numbered-graves', 'q-one-way-prints', 'q-pip-beacon', 'q-pumice-islands', 'q-salt-applause',
    'q-salt-towers', 'q-singing-ice', 'q-slot-canyons', 'q-stone-chair', 'q-stored-light',
    'q-upward-rain', 'q-vending-machine', 'qb-garden', 'qb-schedule', 'qb-taps', 'qc-gong-thunder',
    'qc-harp-wind', 'qc-rust-rain', 'qd-dust-devils', 'qd-hexagons', 'qd-oasis', 'qf-aurora-ice',
    'qf-buried-outpost', 'qf-cryovolcano', 'qf-frost-flowers', 'qf-frozen-ship', 'qf-ice-house',
    'qf-icicle-arches', 'qf-tinkling-breath', 'qfl-falls', 'qfl-lanterns', 'qfl-layers',
    'qfl-long-shadow', 'qg-cloud-sea', 'qg-diamond-patter', 'qg-hatches', 'qg-pip-balloon',
    'qg-red-eye', 'qg-throw', 'qg-wind-farm', 'qh-no-night', 'qh-real-stars', 'qj-afternoon-rain',
    'qj-canopy-ground', 'qj-court-leaves', 'qj-glowing-river', 'qj-gossip-roots', 'qj-lemonade-sap',
    'qj-overgrown-dome', 'qj-pollen-fog', 'qk-cistern', 'qk-hatches', 'qk-vending', 'qm-do-not',
    'qm-gravity-turn', 'qm-posts', 'qm-voice-cables', 'qo-backwards-tides', 'qo-bath-duck',
    'qo-big-strawberries', 'qo-bottle-post', 'qo-candle-hardwax', 'qo-candle-snuffers',
    'qo-chair-rocking', 'qo-chair-shelter', 'qo-lighthouse', 'qo-lost-property', 'qo-old-well',
    'qo-one-song', 'qo-pink-tideline', 'qo-pond-lilies', 'qo-quilt-buttons', 'qo-quilt-pockets',
    'qo-sea-caves', 'qo-snow-globe-hill', 'qo-sponge-squeeze', 'qo-stair-banisters',
    'qo-stair-landings', 'qo-stair-wells', 'qo-sunken-forest', 'qo-teapot-hill',
    'qo-traffic-lights', 'qo-upward-snow', 'qo-velvet-hollow', 'qo-wall-doors', 'qp-wax',
    'qr-couplings', 'qr-guest-book', 'qr-plans', 'qr-vault', 'qs-hollow', 'qt-clock-tower',
    'qt-held-bird', 'qu-after-rain', 'qu-coral-breath', 'qu-gill-waves', 'qu-living-warmth',
    'qu-mattress-ground', 'qu-missing-part', 'qu-spore-skyline', 'qu-strawberry-bubbles',
    'qv-cello', 'qv-green-glass-caves', 'qv-neon-plume', 'qv-risk-sign', 'qw-black-box',
    'qw-old-camp', 'qx-long-calendar', 's-soap-bubbles', 'sc-square-sun', 'tc-inside',
    'tm-short-cut', 'to-bucket-fish', 'ts-hello',
  ],
  'escape-needs-luck': [
    'tm-reboot',
  ],
  // Fixed for rounds from rewriteFrom on (js/content/rewrites.js); the originals stand before.
  'gone-off': [
    'q-spoiling-hour', 'qt-fast-patches',
  ],
  'hurt-last-time': [
    'lb-mites', 'lbr-ticks', 'lbt-rival', 'lc-magpies', 'lfl-underfolk', 'lg-sweeper',
    'lh-under-floor', 'lp-silverfish', 'lr-gnawers', 'ls-calf', 'qb-floor', 'qb-vents', 'qbr-fever',
    'qbr-sneeze', 'qbr-squeeze', 'qbt-turn', 'qbt-wings', 'qfl-crumble', 'qfl-tilt', 'qg-breach',
    'qg-lurch', 'qh-flare', 'qh-leak', 'qk-heat-tiles', 'qk-spill', 'qm-edge', 'qm-runner',
    'qp-damp', 'qp-gusts', 'qr-drift', 'qs-thinning',
  ],
};
