import type { TPageTexts } from '@/i18n/ru'
import { APPLICANT } from './config.ts'
import { startingStats, type TStats } from './upgrades.ts'

type TCharacteristicId = keyof TPageTexts['characteristics']
type TNumbers = Record<string, number>
export interface ICharacteristic { id: TCharacteristicId, numbers: TNumbers, isImproved: boolean }

const PLAYER_START: TStats = { ...startingStats(), health: APPLICANT.playerHealth }

const roundToTenth = (value: number) => Math.round(value * 10) / 10
const percentOf = (value: number, start: number) => Math.round(value / start * 100)

/** In the order of the pause window: the body, the applications, the skills. */
const numbersOf = (stats: TStats): Partial<Record<TCharacteristicId, TNumbers>> => ({
  health: { max: stats.health },
  heal: { n: 1 / stats.healEvery },
  feast: { n: stats.healPerBurn },
  speed: { n: percentOf(stats.speed, PLAYER_START.speed) },
  jump: { n: stats.airJumps },
  damage: { n: stats.damage },
  fire: { n: roundToTenth(1 / (APPLICANT.fireEvery * stats.fireEvery)) },
  extra: { n: 1 + stats.extraShots },
  size: { n: percentOf(stats.wordSize, PLAYER_START.wordSize) },
  pierce: { n: stats.pierces },
  burst: { n: stats.burstWords },
  ...stats.endlessSpam ? { spambot: {} } : { spam: { n: stats.spamShots } },
  direct: { n: roundToTenth(stats.directCooldown) },
  sick: { seconds: stats.sickSeconds, n: roundToTenth(stats.sickCooldown) },
  move: { n: roundToTenth(stats.moveCooldown) },
})

/** What the player is like now, without what passes by itself, such as rage. */
export const characteristicsOf = (stats: TStats, health: number): ICharacteristic[] => {
  const atStart = numbersOf(PLAYER_START)
  return Object.entries(numbersOf(stats)).map(([key, numbers]) => {
    const id = key as TCharacteristicId
    const isImproved = JSON.stringify(numbers) !== JSON.stringify(atStart[id])
    return { id, isImproved, numbers: id === 'health' ? { ...numbers, now: health } : numbers }
  })
}
