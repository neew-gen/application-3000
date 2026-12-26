/** Every number of the balance lives here. Checked by autoplay(), see autoplay.ts. */
export const VIEW = { width: 1600, height: 900, header: 80 }
/** Dark boxes on the red header, one for each counter. */
export const HEADER_BOXES = {
  offer: { left: 285, width: 435 },
  clock: { left: 740, width: 120 },
  race: { left: 880, width: 445 },
  counter: { left: 1345, width: 230 },
}
/** A phone shows this much behind the edges of the map: otherwise the player there is under the thumbs. */
export const THUMB_ROOM = { side: 380, bottom: 170 }
/** Three screens wide, two screens high. */
export const WORLD = { width: 4800, height: 1840, ground: 1750 }
export const GRAVITY = 2000

/** In seconds. The first one is chosen for a new player. The database knows them too: round_seconds. */
export const ROUND_LENGTHS = [90, 120, 180] as const
export type TRoundLength = typeof ROUND_LENGTHS[number]
export const SIREN_AT = 10

/** How many applicants are on the map at a given second, the player included. Linear between the points. */
export const CROWD_BY_SECOND: [second: number, applicants: number][] = [
  [0, 1], [4, 1], [5, 3], [18, 9], [30, 13], [60, 20], [90, 20], [180, 28],
]

/** Health is counted in hits: any word takes one. */
export const APPLICANT = {
  health: 4, playerHealth: 6, healPerBurn: 2, speed: 390, botSpeed: [230, 310], jump: 860, secondJump: 780,
  fireEvery: 0.3, botFireEvery: [0.9, 1.7], shotSpeed: 560, botShotSpeed: 360, respawn: 1.5,
}
/** Seconds the player is forgiven: a jump right after the edge of a card and a press right before the landing. */
export const JUMP_FORGIVENESS = 0.12
export const HR = { health: 20, speed: 260, angrySpeed: 305, fireEvery: 1.1, angryFireEvery: 0.8, shotSpeed: 400 }
/** The HR chases the holder without coming closer than this: words need room to fly. */
export const HR_HOLDER_DISTANCE = 300
/** With the offer, when there is less health than this share: a shield that sends words back, and a jump away from everybody.
 * Somebody jumped right behind: the shield comes later, otherwise the jump is always wasted. */
export const FILTERS = { cooldown: 14, health: 0.7, seconds: 2, lateAfterJump: 3 }
export const IGNORE = { cooldown: 14, health: 0.4, outOfBreath: 3 }
/** Without the offer: a form falls where the holder stood when it was given out. Run away in time and it misses. */
export const TEST_TASK = { cooldown: 5, warning: 0.9, fall: 0.3, height: 520, reach: 85, damage: 1 }
export const OFFER = { safeAfterPickup: 2, noPickupAfterDrop: 0.6, flight: 1500 }

/** The player throws without a button at whoever is this close, about to the edge of the screen. */
export const AUTO_AIM_DISTANCE = 750

/** Strong applicants with names. They hunt only the offer and come back after a burnout: the race is against them too.
 * The last two join only a long round. By then nobody catches up with the leader, so they come with the seconds of the leader
 * multiplied by headStart. The third comes just after the end of the shortest round, otherwise it would win in the last frame.
 * The last two throw smaller things, so they throw more often: all four do the same damage. */
export const CONTENDERS = {
  firstAt: [6, 14, 91, 150], headStart: [0, 0, 1.07, 1.22], backAfter: 3,
  health: 18, damage: 2, speed: 380, fireEvery: [0.33, 0.33, 0.29, 0.29], shotSpeed: 520, spread: 20,
  experience: 9, scale: 1.18,
}

/** The difficulty goes from 0 to 1 and changes a little after every round, see difficulty.ts. This is what it comes to at 1.
 * Only the rivals change: a player made weaker in secret would notice and be angry. */
export const HARDEST = {
  /** Multiplied, and only for shots at the player: otherwise the rivals burn each other out sooner. */
  fireEvery: 0.5, shotSpeed: 1.25,
  contenderHealth: 30, contenderBackAfter: 1.5, contenderLevelEvery: 2,
}

/** How many bots may attack one victim at a time. This is what turns a brawl into duels. */
export const MAX_ATTACKERS = { usual: 2, offerHolder: 3, hr: 3, player: 4 }
export const SIGHT_DISTANCE = 900
/** Bots fight each other only this close, otherwise they stay far from the offer and mean nothing. */
export const FEUD_DISTANCE = 450
/** Bots see the player as if the player stood this much closer: a duel should always find you. */
export const PLAYER_PRIORITY_DISTANCE = 350

/** While the player holds the offer the closest bots go mad now and then: faster, angrier, some jump right behind.
 * fireEvery is for the mad player too. */
export const RAGE = { after: 2, every: [5, 7], bots: 3, jumpers: 1, seconds: 5, speed: 1.6, fireEvery: 0.6 }

/** The player goes mad too: after every second burnout comes back red for a while. */
export const PLAYER_RAGE = { burnouts: 2, seconds: 6, speed: 1.25 }

export const SPAM = { cooldown: 6, shots: 7, every: 0.09, spread: 0.13, botWarning: 0.6 }
export const DIRECT = { cooldown: 7, warning: 0.35, botWarning: 0.7, behind: 120 }
/** Instead of the two above while the player holds the offer: to survive, not to attack. */
export const SICK_LEAVE = { cooldown: 8, seconds: 2.5 }
/** The crowd loses the player for a while: nobody jumps behind and nobody goes mad. */
export const RELOCATION = { cooldown: 7, calm: 4 }
/** Something happens on the map now and then: benefits and a layoff in turn. Nothing new in the last seconds. */
export const EVENTS = { first: [9, 13], every: [15, 20], headline: 2.5, quietEnding: 6 }
/** Upgrades for whoever comes first, several at once in different parts of the map: one is always taken by somebody else.
 * Never appear close to the offer: the holder should not get them for free. */
export const BENEFITS = { atOnce: 3, apart: 1200, lasts: 10, awayFromOffer: 700, reach: 80 }
/** One of the cards closest to the offer turns red, vanishes and comes back. */
export const LAYOFF = { warning: 2, absence: 4, closestCards: 4 }
export const BOT_SKILL_EVERY = [6, 13]
/** A bot that comes at this second may already have one upgrade, at twice this second two, and so on. */
export const NEWCOMER_LEVEL_EVERY = 11
/** Seconds with the offer that teach as much as one rival burnt out. The HR gets nothing for it. */
export const HOLD_EXPERIENCE_EVERY = 2
/** For a usual rival burnt out without the offer in hands and with it: whoever is behind can catch up. */
export const BURN_EXPERIENCE = { hunter: 2.5, holder: 0.5 }
/** A contender comes back one upgrade stronger for every so many seconds of the best rival. */
export const CONTENDER_LEVEL_EVERY = 5
/** After every so many seconds with the offer each hit on the holder takes one more, up to max times.
 * Whoever burns out a rival with the offer in hands is envied one level less.
 * Without the offer the envy goes down as fast as it grew: losing it for a moment does not help, a real break does. */
export const ENVY = { every: 5, max: 3 }
/** At every such level two of the three cards are about survival, at the others all are about attack: otherwise nobody takes attack. */
export const SURVIVAL_LEVEL_EVERY = 2
/** Golden cards: seconds between the words that write themselves, damage of a word sent back, life of the decoy. */
export const SPAMBOT_EVERY = 0.2
export const ANGRY_SHIELD_DAMAGE = 3
export const DECOY_SECONDS = 4
/** Words out of a burnt rival fly at others this close. */
export const CHAIN_DISTANCE = 900
/** Running into a rival with the golden card "ram". */
export const RAM = { damage: 2, every: 0.5, force: 520 }
/** The golden card "leech" heals one at most this often. */
export const LEECH_EVERY = 0.4
/** The golden card "career" makes nobody healthier than this. */
export const MOST_HEALTH = 20
/** The HR learns faster: there is only one of them against ten. */
export const HR_EXPERIENCE = 2

/** Rows of vacancy cards, bottom to top. Each next row is within a double jump and shifted sideways. */
const ROWS: [y: number, cards: [x: number, width: number][]][] = [
  [1530, [[120, 560], [1080, 620], [2090, 620], [3040, 560], [4080, 560]]],
  [1300, [[620, 560], [1560, 600], [2560, 640], [3560, 580]]],
  [1070, [[80, 600], [1080, 540], [2060, 680], [3080, 540], [4120, 600]]],
  [840, [[560, 580], [1580, 540], [2620, 540], [3560, 640]]],
  [610, [[100, 540], [1040, 620], [2080, 640], [3060, 600], [4100, 580]]],
  [380, [[600, 520], [1580, 560], [2560, 600], [3580, 540]]],
]
/** Applicants jump through the cards from below and drop down with the down key. */
export const PLATFORMS = ROWS.flatMap(([y, cards]) => cards.map(([x, width]) => ({ x, y, width, height: 90 })))
