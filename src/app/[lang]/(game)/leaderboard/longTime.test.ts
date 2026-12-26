import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { longTime } from './longTime.ts'

const textOf = (seconds: number) => longTime(seconds, '{n} s', '{minutes} min {seconds} s')

describe('longTime', () => {
  it('counts in seconds up to a minute', () => {
    assert.equal(textOf(30.5), '30.5 s')
  })
  it('counts in minutes from a minute on', () => {
    assert.equal(textOf(60), '1 min 0 s')
    assert.equal(textOf(725.4), '12 min 5 s')
  })
  it('never shows sixty seconds', () => {
    assert.equal(textOf(119.7), '2 min 0 s')
  })
})
