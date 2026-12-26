import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { IRoundLog } from './engine/recorder.ts'
import { roundResult } from './roundResult.ts'

const log: IRoundLog = {
  outcome: 'finished',
  winner: 'You',
  winnerIs: 'player',
  seconds: 60.04,
  held: 12.345,
  rivalsBurnt: 7,
  level: 3,
  difficulty: 0.25,
  events: [
    [0, 'offer', { to: 'HR' }], [6.1, 'cards', ['speed', 'heal', 'jump']], [6.1, 'card', 'heal'], [9.5, 'skill', 'spam'],
    [12.3, 'offer', { to: 'You' }], [14, 'hit', { by: 'HR', damage: 1, health: 3 }], [15, 'burn', { who: 'You', by: 'HR' }],
    [16, 'burn', { who: 'Applicant #7', by: 'You' }], [20, 'pause'], [22, 'skill', 'spam'], [30, 'skill', 'sick'], [40, 'offer', { to: 'You' }],
  ],
}

test('the numbers for funnels are counted from the log', () => {
  assert.deepEqual(roundResult(log, 'You'), {
    outcome: 'finished', winner: 'player', played_seconds: 60, offer_seconds: 12.3, first_offer_second: 12.3, offer_pickups: 2,
    rivals_burnt: 7, burnouts: 1, hits_taken: 1, pauses: 1, level: 3, difficulty: 0.25,
    upgrades_offered: ['speed', 'heal', 'jump'], upgrades_taken: ['heal'], skill_uses: { spam: 2, sick: 1 },
  })
})

test('a round without the offer has no first second of it', () => {
  const { first_offer_second, offer_pickups, winner } = roundResult({ ...log, outcome: 'left', winnerIs: undefined, events: [] }, 'You')
  assert.deepEqual([first_offer_second, offer_pickups, winner], [null, 0, null])
})
