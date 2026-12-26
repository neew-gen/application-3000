import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isNear, pickFarApart } from './geometry.ts'

describe('isNear', () => {
  const screen = { left: 1000, right: 2600, top: 500, bottom: 1400 }

  it('takes in whoever is on the screen or a little behind its edge', () => {
    for (const point of [{ x: 1800, y: 900 }, { x: 701, y: 900 }, { x: 2899, y: 900 }, { x: 1800, y: 201 }, { x: 1800, y: 1699 }]) {
      assert.equal(isNear(screen, point, 300), true, JSON.stringify(point))
    }
  })

  it('leaves out whoever is far behind any edge', () => {
    for (const point of [{ x: 699, y: 900 }, { x: 2901, y: 900 }, { x: 1800, y: 199 }, { x: 1800, y: 1701 }]) {
      assert.equal(isNear(screen, point, 300), false, JSON.stringify(point))
    }
  })
})

describe('pickFarApart', () => {
  const [left, middle, right] = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }]
  const betweenLeftAndMiddle = { x: 60, y: 0 }

  it('gives up a place that leaves no room for the rest', () => {
    assert.deepEqual(pickFarApart([betweenLeftAndMiddle, left, middle, right], 3, 90), [left, middle, right])
  })

  it('gives as many as fit when there is no room for all', () => {
    assert.equal(pickFarApart([left, middle, right], 3, 150).length, 2)
  })
})
