import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextDifficulty } from './difficulty.ts'

const after = (current: number, own: number, rival: number) =>
  nextDifficulty(current, [{ name: 'You', seconds: own }, { name: 'HR', seconds: rival }].sort((a, b) => b.seconds - a.seconds), 'You')

describe('the difficulty of the next round', () => {
  it('grows after an easy win and falls after a crushing defeat', () => {
    assert.ok(after(0.5, 60, 5) > 0.5)
    assert.ok(after(0.5, 3, 50) < 0.5)
  })
  it('hardly changes after a close round', () => {
    for (const [own, rival] of [[31, 29], [29, 31]]) assert.ok(Math.abs(after(0.5, own, rival) - 0.5) < 0.02)
  })
  it('never jumps', () => {
    for (const [own, rival] of [[90, 0], [0, 90]]) assert.ok(Math.abs(after(0.5, own, rival) - 0.5) < 0.12)
  })
  it('stays between the easiest and the hardest', () => {
    assert.equal(after(0, 0, 90), 0)
    assert.equal(after(1, 90, 0), 1)
  })
})
