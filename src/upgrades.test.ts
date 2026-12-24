import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFENCE_UPGRADES, HR_UPGRADES, PLAYER_UPGRADES, UPGRADES, levelCost, offerUpgrades, playerCards, startingStats } from './upgrades.ts'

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
  it('gives a defence card to whoever holds the offer, without repeats', () => {
    for (let i = 0; i < 200; i++) {
      const cards = playerCards(new Map(), true)
      assert.equal(new Set(cards).size, 3)
      assert.ok(cards.some(card => DEFENCE_UPGRADES.includes(card)))
    }
  })
  it('levels cost more and more', () => assert.deepEqual([1, 2, 3].map(levelCost), [3, 5, 7]))
})
