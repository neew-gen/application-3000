import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PLATFORMS, WORLD } from './config.ts'
import { chanceIn, crowdSize, isExchange, nextStep, paperStage, placings, redness, envy } from './rules.ts'

describe('crowdSize', () => {
  it('starts one on one and grows to thirty', () => {
    assert.deepEqual([0, 4, 5, 18, 30, 59].map(crowdSize), [1, 1, 3, 20, 30, 30])
  })
  it('never shrinks', () => {
    for (let s = 1; s < 60; s++) assert.ok(crowdSize(s) >= crowdSize(s - 1))
  })
})

describe('looks follow health', () => {
  it('paper wears out in three steps', () => assert.deepEqual([100, 66, 33].map(paperStage), [0, 1, 2]))
  it('HR turns red as patience ends', () => assert.deepEqual([100, 81, 60, 1, 0, -5].map(redness), [0, 0, 2, 4, 4, 4]))
})

describe('placings', () => {
  it('puts the last holder first even with less time, then sorts by time', () => {
    const held = new Map([['HR', 60], ['Вы', 3], ['Кандидат', 20]])
    assert.deepEqual(placings(held, 'Вы').map(r => r.name), ['Вы', 'HR', 'Кандидат'])
  })
})

describe('isExchange', () => {
  it('words of a duel knock each other out', () => {
    assert.ok(isExchange({ from: 'you' }, { from: 'bot', target: 'you' }))
    assert.ok(isExchange({ from: 'you' }, { from: 'HR' }))
    assert.ok(isExchange({ from: 'a', target: 'b' }, { from: 'b', target: 'a' }))
  })
  it('own words and words from other duels fly past', () => {
    assert.ok(!isExchange({ from: 'you' }, { from: 'you' }))
    assert.ok(!isExchange({ from: 'you' }, { from: 'a', target: 'b' }))
  })
})

describe('chanceIn', () => {
  it('gives the same odds in a second on 60 Hz and 120 Hz screens', () => {
    const inSecond = (fps: number) => 1 - (1 - chanceIn(0.08, 1 / fps)) ** fps
    assert.ok(Math.abs(inSecond(60) - inSecond(120)) < 1e-9)
    assert.ok(Math.abs(chanceIn(0.08, 1 / 60) - 0.08) < 1e-9)
  })
})

describe('map', () => {
  it('lets anyone climb from the ground to the top row, from any place', () => {
    const top = Math.min(...PLATFORMS.map(card => card.y))
    for (let start = 60; start < WORLD.width; start += 120) {
      let x = start, feet = WORLD.ground
      while (feet > top) {
        const step = nextStep(PLATFORMS, x, feet, 2400)
        assert.ok(step, `stuck at ${x}, ${feet}`)
        x = step.goal
        feet = step.y
      }
    }
  })
  it('envy grows by one every so many seconds', () => assert.deepEqual([0, 7.9, 8, 20].map(seconds => envy(seconds, 8)), [1, 1, 2, 3]))
})
