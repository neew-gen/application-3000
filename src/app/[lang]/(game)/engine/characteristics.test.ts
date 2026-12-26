import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { characteristicsOf } from './characteristics.ts'
import { COMBOS } from './combos.ts'
import { APPLICANT } from './config.ts'
import { PLAYER_UPGRADES, startingStats, type TUpgradeId } from './upgrades.ts'

const playerWith = (...ids: TUpgradeId[]) => {
  const stats = { ...startingStats(), health: APPLICANT.playerHealth }
  for (const id of ids) [...PLAYER_UPGRADES, ...COMBOS].find(upgrade => upgrade.id === id)?.apply(stats)
  return characteristicsOf(stats, 5)
}
const improvedWith = (...ids: TUpgradeId[]) => playerWith(...ids).filter(({ isImproved }) => isImproved).map(({ id }) => id)
const numbersWith = (id: TUpgradeId, times: number) => playerWith(...Array<TUpgradeId>(times).fill(id)).find(row => row.id === id)?.numbers

describe('characteristics', () => {
  it('nothing is improved at the start', () => {
    assert.deepEqual(improvedWith(), [])
    assert.deepEqual(playerWith()[0].numbers, { max: 6, now: 5 })
  })
  it('every card improves the row of its own', () => {
    const rowOf: Partial<Record<TUpgradeId, string>> = { chronic: 'sick' }
    for (const { id } of PLAYER_UPGRADES) assert.deepEqual(improvedWith(id), [rowOf[id] ?? id])
    assert.deepEqual(improvedWith('spambot'), ['spambot'])
  })
  it('health recovers as much faster as the card says, both times', () => {
    assert.deepEqual([0, 1, 2].map(times => numbersWith('heal', times)?.n), [0, 0.25, 0.5])
    assert.deepEqual([0, 1, 2].map(times => numbersWith('feast', times)?.n), [2, 4, 6])
  })
})
