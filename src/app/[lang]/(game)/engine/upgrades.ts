import type { TGameTexts } from '@/i18n/ru'
import { readyCombo } from './combos.ts'
import { APPLICANT, DIRECT, HR, RELOCATION, SICK_LEAVE, SPAM, SURVIVAL_LEVEL_EVERY } from './config.ts'

export const startingStats = () => ({
  health: APPLICANT.health,
  damage: 1,
  speed: APPLICANT.speed,
  fireEvery: 1,
  extraShots: 0,
  wordSize: 1,
  airJumps: 1,
  spamShots: SPAM.shots,
  directCooldown: DIRECT.cooldown,
  healEvery: Infinity,
  sickSeconds: SICK_LEAVE.seconds,
  sickCooldown: SICK_LEAVE.cooldown,
  moveCooldown: RELOCATION.cooldown,
  endlessSpam: false,
  angryShield: false,
  stealingJump: false,
  leavesDecoy: false,
  pierces: 0,
  burstWords: 0,
  healPerBurn: APPLICANT.healPerBurn,
  chainsBursts: false,
  rams: false,
  healsByHits: false,
  growsByBurns: false,
})
export type TStats = ReturnType<typeof startingStats>
export const hrStats = (): TStats => ({ ...startingStats(), health: HR.health, speed: HR.speed })

export type TUpgradeId = keyof TGameTexts['upgrades']
export interface IUpgrade { id: TUpgradeId, max: number, apply: (stats: TStats) => void }

export const UPGRADES: IUpgrade[] = [
  { id: 'health', max: 3, apply: stats => { stats.health += 2 } },
  { id: 'damage', max: 2, apply: stats => { stats.damage += 1 } },
  { id: 'speed', max: 2, apply: stats => { stats.speed *= 1.2 } },
  { id: 'fire', max: 2, apply: stats => { stats.fireEvery /= 1.3 } },
  { id: 'extra', max: 2, apply: stats => { stats.extraShots += 1 } },
  { id: 'size', max: 2, apply: stats => { stats.wordSize *= 1.4 } },
  { id: 'jump', max: 1, apply: stats => { stats.airJumps += 1 } },
  { id: 'spam', max: 2, apply: stats => { stats.spamShots += 5 } },
  { id: 'direct', max: 1, apply: stats => { stats.directCooldown /= 2 } },
  { id: 'heal', max: 2, apply: stats => { stats.healEvery = stats.healEvery === Infinity ? 4 : 2 } },
]

/** All of them together must leave a gap between two sick leaves, otherwise the shield never ends. */
export const DEFENCE_UPGRADES: IUpgrade[] = [
  { id: 'sick', max: 1, apply: stats => { stats.sickSeconds += 1.5 } },
  { id: 'chronic', max: 1, apply: stats => { stats.sickCooldown /= 1.5 } },
  { id: 'move', max: 1, apply: stats => { stats.moveCooldown /= 2 } },
]
/** The crowd does not get these: ten bursting bots would fill the screen. */
const PLAYER_ATTACK_UPGRADES: IUpgrade[] = [
  { id: 'pierce', max: 2, apply: stats => { stats.pierces += 1 } },
  { id: 'burst', max: 2, apply: stats => { stats.burstWords += 5 } },
]
const PLAYER_SURVIVAL_UPGRADES: IUpgrade[] = [
  { id: 'feast', max: 2, apply: stats => { stats.healPerBurn += 2 } },
]
export const PLAYER_UPGRADES = [...UPGRADES, ...DEFENCE_UPGRADES, ...PLAYER_ATTACK_UPGRADES, ...PLAYER_SURVIVAL_UPGRADES]

export const HR_UPGRADES: IUpgrade[] = [
  { id: 'health', max: 3, apply: stats => { stats.health += 4 } },
  { id: 'fire', max: 3, apply: stats => { stats.fireEvery /= 1.25 } },
  { id: 'extra', max: 2, apply: stats => { stats.extraShots += 1 } },
  { id: 'speed', max: 2, apply: stats => { stats.speed *= 1.12 } },
  { id: 'size', max: 2, apply: stats => { stats.wordSize *= 1.35 } },
]

export const shoutOf = (id: TUpgradeId, { upgrades, hrUpgrades }: TGameTexts, isHr = false) => {
  const hrTitles: Partial<Record<TUpgradeId, string>> = hrUpgrades
  const title = (isHr && hrTitles[id]) || upgrades[id].title
  return `${title}!`
}

/** 2, 3, 5, 6, 8, 9, 11… rivals. */
export const levelCost = (level: number) => Math.floor(level * 1.5 + 0.5)

const CARDS_COUNT = 3

export const offerUpgrades = (
  takenUpgrades: Map<string, number>,
  upgrades: IUpgrade[] = UPGRADES,
  random: () => number = Math.random,
): IUpgrade[] => {
  const available = upgrades.filter(({ id, max }) => (takenUpgrades.get(id) ?? 0) < max)
  const offered: IUpgrade[] = []
  while (offered.length < CARDS_COUNT && available.length) {
    const randomIndex = Math.floor(random() * available.length)
    offered.push(...available.splice(randomIndex, 1))
  }
  return offered
}

export const SURVIVAL_UPGRADES = [...UPGRADES.filter(({ id }) => id === 'health' || id === 'heal'), ...DEFENCE_UPGRADES, ...PLAYER_SURVIVAL_UPGRADES]
const ATTACK_UPGRADES = PLAYER_UPGRADES.filter(upgrade => !SURVIVAL_UPGRADES.includes(upgrade))

export const playerCards = (takenUpgrades: Map<string, number>, level: number, random: () => number = Math.random): IUpgrade[] => {
  const attack = offerUpgrades(takenUpgrades, ATTACK_UPGRADES, random)
  const survival = offerUpgrades(takenUpgrades, SURVIVAL_UPGRADES, random)
  const isSurvivalLevel = (level - 1) % SURVIVAL_LEVEL_EVERY === 0
  const cards = isSurvivalLevel ? [...survival.slice(0, 2), ...attack] : [...attack, ...survival]
  const combo = readyCombo(takenUpgrades)
  return combo ? [...cards.slice(0, CARDS_COUNT - 1), combo] : cards.slice(0, CARDS_COUNT)
}
