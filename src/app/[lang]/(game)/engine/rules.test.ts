import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dictionaryOf } from '../../../../i18n/languages.ts'
import { CONTENDER_IDS } from './characters/contenders/contender.ts'
import { CONTENDERS, PLATFORMS, ROUND_LENGTHS, WORLD } from './config.ts'
import { chancePerFrame, closestStandingX, crowdSize, canCollide, nextPlatform, type IPlatform, damageStage, placings, redness, envyLevel } from './rules.ts'

describe('crowdSize', () => {
  it('starts one on one and grows to twenty', () => {
    assert.deepEqual([0, 4, 5, 18, 30, 60, 89].map(crowdSize), [1, 1, 3, 9, 13, 20, 20])
  })
  it('never shrinks', () => {
    for (let second = 1; second < Math.max(...ROUND_LENGTHS); second++) assert.ok(crowdSize(second) >= crowdSize(second - 1))
  })
  it('grows again in a long round', () => assert.deepEqual([90, 120, 180].map(crowdSize), [20, 22, 28]))
})

describe('contenders', () => {
  it('nobody comes in the last seconds of a round: there would be no time to answer', () => {
    for (const length of ROUND_LENGTHS) {
      assert.ok(CONTENDERS.firstAt.every(second => second > length || second <= length - 25))
    }
  })
  it('everyone has a name, a look, words of their own and a head start', () => {
    for (const language of ['ru', 'en'] as const) {
      const { contenders, contenderShouts } = dictionaryOf(language).game
      const count = contenders.length
      assert.deepEqual([CONTENDERS.firstAt, CONTENDERS.headStart, CONTENDER_IDS].map(({ length }) => length), [count, count, count])
      assert.ok(CONTENDER_IDS.every(id => contenderShouts[id].length > 1))
    }
  })
})

describe('looks follow health', () => {
  it('paper wears out in three steps', () => assert.deepEqual([100, 66, 33].map(damageStage), [0, 1, 2]))
  it('HR turns red as patience ends', () => assert.deepEqual([100, 81, 60, 1, 0, -5].map(redness), [0, 0, 2, 4, 4, 4]))
})

describe('placings', () => {
  it('puts whoever held the offer the longest first', () => {
    const held = new Map([['HR', 12], ['Вы', 25], ['Кандидат', 20]])
    assert.deepEqual(placings(held).map(({ name }) => name), ['Вы', 'Кандидат', 'HR'])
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
  it('nobody dithers between two cards, although a decision is always one frame late', () => {
    const turnsOnTheWay = (start: number, feet: number, targetX: number) => {
      let seenX = start
      let x = start - 4
      let side = -1
      let turns = 0
      let chosen: IPlatform | undefined
      for (let frame = 0; frame < 40; frame++) {
        chosen = nextPlatform({ platforms: PLATFORMS, x: seenX, feet, targetX, chosen })
        const distanceX = (chosen ? closestStandingX(chosen, seenX) : targetX) - seenX
        const newSide = Math.abs(distanceX) > 26 ? Math.sign(distanceX) : 0
        if (newSide && newSide !== side) turns++
        side = newSide || side
        seenX = x
        x += newSide * 4.33
      }
      return turns
    }
    for (const feet of [700, 995, 1200]) {
      for (let start = 100; start < WORLD.width - 100; start += 7) {
        for (const targetX of [400, 995, 2400, 3830]) assert.ok(turnsOnTheWay(start, feet, targetX) < 4, `${start}, ${feet} to ${targetX}`)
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
