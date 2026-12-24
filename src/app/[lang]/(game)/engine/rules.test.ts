import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dictionaryOf } from '../../../../i18n/languages.ts'
import { PLATFORMS, WORLD } from './config.ts'
import { chancePerFrame, crowdSize, canCollide, nextPlatform, damageStage, placings, redness, envyLevel } from './rules.ts'

describe('crowdSize', () => {
  it('starts one on one and grows to thirty', () => {
    assert.deepEqual([0, 4, 5, 18, 30, 59].map(crowdSize), [1, 1, 3, 20, 30, 30])
  })
  it('never shrinks', () => {
    for (let second = 1; second < 60; second++) assert.ok(crowdSize(second) >= crowdSize(second - 1))
  })
})

describe('looks follow health', () => {
  it('paper wears out in three steps', () => assert.deepEqual([100, 66, 33].map(damageStage), [0, 1, 2]))
  it('HR turns red as patience ends', () => assert.deepEqual([100, 81, 60, 1, 0, -5].map(redness), [0, 0, 2, 4, 4, 4]))
})

describe('placings', () => {
  it('puts the last holder first even with less time, then sorts by time', () => {
    const held = new Map([['HR', 60], ['Вы', 3], ['Кандидат', 20]])
    assert.deepEqual(placings(held, 'Вы').map(({ name }) => name), ['Вы', 'HR', 'Кандидат'])
  })
})

describe('canCollide', () => {
  it('words of a duel knock each other out', () => {
    assert.ok(canCollide({ from: 'you' }, { from: 'bot', target: 'you' }))
    assert.ok(canCollide({ from: 'you' }, { from: 'HR' }))
    assert.ok(canCollide({ from: 'a', target: 'b' }, { from: 'b', target: 'a' }))
  })
  it('own words and words from other duels fly past', () => {
    assert.ok(!canCollide({ from: 'you' }, { from: 'you' }))
    assert.ok(!canCollide({ from: 'you' }, { from: 'a', target: 'b' }))
  })
})

describe('chancePerFrame', () => {
  it('gives the same odds in a second on 60 Hz and 120 Hz screens', () => {
    const inSecond = (fps: number) => 1 - (1 - chancePerFrame(0.08, 1 / fps)) ** fps
    assert.ok(Math.abs(inSecond(60) - inSecond(120)) < 1e-9)
    assert.ok(Math.abs(chancePerFrame(0.08, 1 / 60) - 0.08) < 1e-9)
  })
})

describe('map', () => {
  it('lets anyone climb from the ground to the top row, from any place', () => {
    const topRow = Math.min(...PLATFORMS.map(({ y }) => y))
    for (let start = 60; start < WORLD.width; start += 120) {
      let x = start
      let feet: number = WORLD.ground
      while (feet > topRow) {
        const platform = nextPlatform({ platforms: PLATFORMS, x, feet, targetX: 2400 })
        assert.ok(platform, `stuck at ${x}, ${feet}`)
        x = platform.standingX
        feet = platform.y
      }
    }
  })
  it('every card has its vacancy', () => assert.equal(dictionaryOf('ru').game.vacancies.length, PLATFORMS.length))
})

describe('envyLevel', () => {
  it('grows by one every so many seconds', () => {
    assert.deepEqual([0, 7.9, 8, 20].map(seconds => envyLevel(seconds, 8)), [1, 1, 2, 3])
  })
})
