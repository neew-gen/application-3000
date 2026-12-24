import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { SICK_LEAVE } from './config.ts'
import { DEFENCE_UPGRADES, HR_UPGRADES, PLAYER_UPGRADES, SURVIVAL_UPGRADES, UPGRADES, levelCost, offerUpgrades, playerCards, startingStats } from './upgrades.ts'

describe('upgrades', () => {
  it('offers three different ones', () => {
    for (let i = 0; i < 200; i++) assert.equal(new Set(offerUpgrades(new Map()).map(one => one.id)).size, 3)
  })
  it('never offers what is already at its limit', () => {
    const taken = new Map(UPGRADES.slice(1).map(one => [one.id, one.max]))
    assert.deepEqual(offerUpgrades(taken).map(one => one.id), [UPGRADES[0].id])
    assert.deepEqual(offerUpgrades(new Map(UPGRADES.map(one => [one.id, one.max]))), [])
  })
  it('each one changes the stats', () => {
    for (const one of [...PLAYER_UPGRADES, ...HR_UPGRADES]) {
      const stats = startingStats()
      one.apply(stats)
      assert.notDeepEqual(stats, startingStats(), one.id)
    }
  })
  it('gives only attack at one level and mostly survival at the next', () => {
    const survival = (level: number, taken = new Map<string, number>()) => {
      const cards = playerCards(taken, level)
      assert.equal(new Set(cards).size, 3)
      return cards.filter(card => SURVIVAL_UPGRADES.includes(card)).length
    }
    for (let i = 0; i < 100; i++) assert.deepEqual([2, 3, 4, 5].map(level => survival(level)), [0, 2, 0, 2])
    assert.equal(survival(3, new Map(SURVIVAL_UPGRADES.map(one => [one.id, one.max]))), 0)
  })
  it('all defence cards together do not make the shield endless', () => {
    const stats = startingStats()
    for (const { max, apply } of DEFENCE_UPGRADES) for (let i = 0; i < max; i++) apply(stats)
    assert.ok(stats.sickSeconds > SICK_LEAVE.seconds)
    assert.ok(stats.sickCooldown - stats.sickSeconds >= 1)
  })
  it('levels cost more and more', () => assert.deepEqual([1, 2, 3].map(levelCost), [2, 3, 4]))
})
