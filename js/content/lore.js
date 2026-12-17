// Codex threads and entries. Fragments link with lore: '#thread', which unlocks
// the next locked entry of that thread, in order, so each story unfolds piece by piece.
//
// Lore bible (keep fragments consistent with this):
// - Brightwell Interstellar surveys planets for settlement. It hires the player (and many
//   others) on one-year "Survey Tenancy" contracts to live on a world and report whether
//   it is livable. It cuts corners.
// - PIP is its well-meaning, badly calibrated survey AI.
// - The Former Tenants built and owned these worlds, then "left". Their machines still run.
// - The Driftfolk are independent settlers who never stay a full year anywhere.
// - The mystery: Tenant worlds stay asleep while occupied for a full year. Brightwell is
//   paid (by the Tenants' own systems) for occupancy: the "survey" is the cover story,
//   which is why it hires so many surveyors and why every contract is exactly one year. The lease is nearly up.

export const THREADS = [
  { id: 'brightwell', title: 'Brightwell Interstellar' },
  { id: 'pip', title: 'PIP' },
  { id: 'tenants', title: 'The Former Tenants' },
  { id: 'driftfolk', title: 'The Driftfolk' },
  { id: 'mystery', title: 'Something Counting' },
];

const e = (thread, order, title, text) => ({ id: `${thread}-${order}`, thread, order, title, text });

export const CODEX = [
  e('brightwell', 1, 'Brightwell Interstellar', "Founded on the slogan \"Every world is home if you're brave enough!\", Brightwell Interstellar has relocated over two million colonists. Asked where to, a spokesperson said \"all over!\" and left the room."),
  e('brightwell', 2, 'The Survey Tenancy Contract', 'Every surveyor signs a one-year Survey Tenancy Contract: live on the planet, report whether it is livable. Brightwell provides a SunnyDome™, ninety days of NutriLoaf™, and "moral support". Under Clause 14, a surveyor who does not survive the year still counts as completing the survey.'),
  e('brightwell', 3, 'SunnyDome™', 'A pop-up habitat that sets itself up in under four minutes. It is rated for "most weather". Brightwell has recalled it six times. The seventh model is called the SunnyDome™ Classic.'),
  e('brightwell', 4, 'NutriLoaf™', 'Contains every nutrient a human needs, plus three that nobody needs. Its flavour is officially listed as "yes".'),
  e('brightwell', 5, 'Sold Twice', 'An internal audit found that 14% of Brightwell planets had been sold more than once. The board called it "a clerical miracle" and gave the sales team a bonus.'),
  e('brightwell', 6, 'The Terraforming Division', 'Promises "Earth-like conditions in under a decade". So far it has produced one lawn, painted on.'),
  e('brightwell', 7, 'Retention Program', "The Surveyor Retention Program counts surveyors who are still alive when their contract ends. The figure appears in the brochure's footer, in a typeface designed to be unreadable."),
  e('brightwell', 8, 'Data Masts', 'Every Brightwell world has a data mast that records the colonist\'s heartbeat every hour for a year. Brightwell says this is "for your safety". The data goes to someone other than Brightwell.'),
  e('brightwell', 9, 'The Board', 'Nobody has met the Brightwell board in person. Board meetings take place in an empty room with the lights off, and the minutes are always signed in the same unfamiliar alphabet.'),
  e('brightwell', 10, 'Quarterly Report (Redacted)', 'Revenue: [REDACTED]. Colonists placed: 41,200. Colony-years delivered: 18,950. Client satisfaction: "adequate". Client: [REDACTED].'),
  e('brightwell', 11, 'The Founding Deed', "Brightwell's founding deed is not written on paper. It is carved into a sheet of metal that is warm to the touch, and its first line, translated, reads: \"Keep them occupied.\""),
  e('brightwell', 12, 'Memo: Final Quarter', 'To all staff: the client tells us the lease is nearly up. Please increase placements by 400%. Do not tell the colonists why. Have a sunny day!'),

  e('pip', 1, 'PIP', "PIP, the Planetary Inspection Program, is Brightwell's survey AI. It has visited over nine thousand worlds and has given every one of them at least two stars."),
  e('pip', 2, "PIP's Methodology", "PIP rates each planet by how it feels about it. Brightwell's engineers tried to change this once. PIP was very upset."),
  e('pip', 3, 'Beacons', 'Wherever PIP surveys, it leaves a beacon that broadcasts its rating forever. Some beacons have outlived the planets they describe.'),
  e('pip', 4, 'Drone Losses', 'PIP has lost 61% of its survey drones. Its official position is that they "liked it there and decided to stay".'),
  e('pip', 5, 'Complaint Log', 'Colonists have sent PIP 200,000 complaints. PIP has answered every single one with a heart emoji.'),
  e('pip', 6, "PIP's Diary", "From a recovered drive: \"I'm not supposed to know what the colonists are for. I do know. I try to give the nice planets more stars. I hope that helps.\""),

  e('tenants', 1, 'The Former Tenants', 'A species that lived on, or in, thousands of worlds and then left. Brightwell calls them the Former Tenants because the alternative, "the Owners", tested badly with focus groups.'),
  e('tenants', 2, 'Terraces', "Hundreds of worlds carry perfectly regular terraces. They do not line up with their sun. They line up with each other, across light-years."),
  e('tenants', 3, 'Doors', 'Former Tenant doors are always locked from the inside, and always warm.'),
  e('tenants', 4, 'Roads', 'On every Tenant world, all of the roads meet at one point. At that point there is always a chair.'),
  e('tenants', 5, 'Statues', 'Every statue points at the same spot in the sky, a spot that drifts very slowly over the centuries. Brightwell has stopped measuring where.'),
  e('tenants', 6, 'Machines', 'Their machines are still running, still maintaining worlds for owners who have not come back. They seem to treat colonists as a kind of weather.'),
  e('tenants', 7, 'Arks', 'Some of their planets are not planets at all. They are vehicles, parked, with the engines idling.'),
  e('tenants', 8, 'The Plaque', 'The same plaque appears on every Tenant world. Brightwell translates it as "WELCOME". Driftfolk scholars say it means "OCCUPIED". Both agree it was left for whoever comes back.'),
  e('tenants', 9, 'Where They Went', 'The Former Tenants never left. They are asleep, all together, somewhere they built for the purpose, and they asked to be woken only if their houses were ever left empty.'),

  e('driftfolk', 1, 'The Driftfolk', 'Independent settlers who reached hundreds of worlds long before Brightwell, in ships made from whatever was lying around. They do not sign contracts.'),
  e('driftfolk', 2, 'Hand Cairns', 'A cairn with a painted hand marks a Driftfolk cache. The rule is to take what you need and leave the jam. Nobody remembers why the jam.'),
  e('driftfolk', 3, 'Warning Signs', "Driftfolk warning signs are blunt, and they are always right. Brightwell's legal department classifies them as \"graffiti\"."),
  e('driftfolk', 4, 'On Brightwell', 'As the Driftfolk say: "Brightwell sells you a year. Nobody asks them what the year is for."'),
  e('driftfolk', 5, 'Sled-Beasts', 'The Driftfolk bred their sled-beasts for warmth, loyalty and a lifelong love of whistling. Some went feral. They still come when you whistle.'),
  e('driftfolk', 6, 'The Long Walk', 'The Driftfolk never stay on any planet for a full year. They believe that if you do, "something starts counting".'),
  e('driftfolk', 7, 'Driftfolk Scholars', 'The Driftfolk have been translating Tenant script for generations. In their oldest dictionary, only one word is underlined: the one Brightwell translates as "welcome".'),

  e('mystery', 1, 'The Hum', 'On many worlds the bedrock hums in time with the nearest human heartbeat. It is not copying you. It is counting you.'),
  e('mystery', 2, 'The Noises Have Names', "Colonists' logs from unrelated worlds describe the same noises and give them the same names, although none of the writers ever met."),
  e('mystery', 3, 'Shared Dreams', 'Colonists on different planets report the same dream: a huge, quiet house where every room is a planet, and someone walking from room to room, checking that the lights are on.'),
  e('mystery', 4, 'The Watcher', 'The eye that opens in the sky each night is not looking at the planet. It is checking whether anyone is on it.'),
  e('mystery', 5, 'Occupancy', 'A Former Tenant world goes quiet while someone lives on it for a full year. When nobody does, it begins to wake up.'),
  e('mystery', 6, 'The Lease', "The survey was never the point. Brightwell sells occupancy. Each surveyor who lasts a year keeps one sleeping world asleep a little longer, and someone pays Brightwell very well for it."),
  e('mystery', 7, 'Lease Renewal', 'The lease is nearly up. The Former Tenants are coming home to see who has been living in their house, and whether they kept the lights on.'),
];
