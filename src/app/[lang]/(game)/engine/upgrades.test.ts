import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { COMBOS, recipeOf } from './combos.ts'
import { SICK_LEAVE } from './config.ts'
import { DEFENCE_UPGRADES, HR_UPGRADES, PLAYER_UPGRADES, SURVIVAL_UPGRADES, UPGRADES, levelCost, offerUpgrades, playerCards, startingStats } from './upgrades.ts'

describe('upgrades', () => {
  it('offers three different ones', () => {
    for (let i = 0; i < 200; i++) assert.equal(new Set(offerUpgrades(new Map()).map(upgrade => upgrade.id)).size, 3)
  })
  it('never offers what is already at its limit', () => {
    const taken = new Map(UPGRADES.slice(1).map(upgrade => [upgrade.id, upgrade.max]))
    assert.deepEqual(offerUpgrades(taken).map(upgrade => upgrade.id), [UPGRADES[0].id])
    assert.deepEqual(offerUpgrades(new Map(UPGRADES.map(upgrade => [upgrade.id, upgrade.max]))), [])
  })
  it('each one changes the stats', () => {
    for (const upgrade of [...PLAYER_UPGRADES, ...HR_UPGRADES, ...COMBOS]) {
      const stats = startingStats()
      upgrade.apply(stats)
      assert.notDeepEqual(stats, startingStats(), upgrade.id)
    }
  })
  it('gives only attack at one level and mostly survival at the next', () => {
    const survival = (level: number, taken = new Map<string, number>()) => {
      const cards = playerCards(taken, level)
      assert.equal(new Set(cards).size, 3)
      return cards.filter(card => SURVIVAL_UPGRADES.includes(card)).length
    }
    for (let i = 0; i < 100; i++) assert.deepEqual([2, 3, 4, 5].map(level => survival(level)), [0, 2, 0, 2])
    assert.equal(survival(3, new Map(SURVIVAL_UPGRADES.map(upgrade => [upgrade.id, upgrade.max]))), 0)
  })
  it('all defence cards together do not make the shield endless', () => {
    const stats = startingStats()
    for (const { max, apply } of DEFENCE_UPGRADES) for (let i = 0; i < max; i++) apply(stats)
    assert.ok(stats.sickSeconds > SICK_LEAVE.seconds)
    assert.ok(stats.sickCooldown - stats.sickSeconds >= 1)
  })
  it('a golden card always comes when both of its parts are taken, and only once', () => {
    for (const { id, parts } of COMBOS) {
      const has = (...taken: string[]) => playerCards(new Map(taken.map(name => [name, 1])), 2).some(card => card.id === id)
      assert.deepEqual([has(), has(parts[0]), has(parts[1]), has(...parts), has(...parts, id)], [false, false, false, true, false], id)
    }
  })
  it('levels cost more and more', () => assert.deepEqual([1, 2, 3, 4, 5].map(levelCost), [2, 3, 5, 6, 8]))
})

describe('recipeOf', () => {
  it('knows the other half and whether the player has it', () => {
    assert.deepEqual(recipeOf('fire', { taken: ['spam'], openCombos: ['spambot'] }), { combo: 'spambot', otherPart: 'spam', isOpen: true, isReady: true })
    assert.deepEqual(recipeOf('spam', { taken: [], openCombos: [] }), { combo: 'spambot', otherPart: 'fire', isOpen: false, isReady: false })
  })
  it('is silent for a combo itself and for one collected in this round', () => {
    assert.equal(recipeOf('spambot', { taken: [], openCombos: [] }), undefined)
    assert.equal(recipeOf('fire', { taken: ['spam', 'spambot'], openCombos: ['spambot'] }), undefined)
  })
})
