import { clamp } from './engine/geometry.ts'
import type { IRoundResult } from './engine/rules.ts'
import { makeSavedValue } from './savedValue.ts'

const savedDifficulty = makeSavedValue('difficulty')

const NEW_PLAYER = 0.35
/** The player should win a bit more often than lose: with this lead the next round stays as it is. */
const COMFORTABLE_LEAD = 0.15
/** How much one round may change. Small, so that it feels like learning and not like another game. */
const STEP = 0.1

/** The results go from the winner down. 1 when only the player held the offer, -1 when only the best rival did. */
const leadOf = (results: IRoundResult[], playerName: string) => {
  const own = results.find(({ name }) => name === playerName)?.seconds ?? 0
  const best = results.find(({ name }) => name !== playerName)?.seconds ?? 0
  return own + best ? (own - best) / (own + best) : 0
}

export const nextDifficulty = (current: number, results: IRoundResult[], playerName: string) =>
  clamp(current + (leadOf(results, playerName) - COMFORTABLE_LEAD) * STEP, 0, 1)

/** Written by hand or by an older version it may be anything. */
export const readDifficulty = () => {
  const saved = savedDifficulty.read()
  const difficulty = Number(saved)
  return saved !== null && difficulty >= 0 && difficulty <= 1 ? difficulty : NEW_PLAYER
}

/** Every finished round makes the next one a little harder or easier. Nobody is told about it. */
export const adaptDifficulty = (results: IRoundResult[], playerName: string) =>
  savedDifficulty.save(nextDifficulty(readDifficulty(), results, playerName).toFixed(3))
