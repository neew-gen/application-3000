import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  bendLimb, burnoutPose, footAt, refusingArm, refusingPose, RUN_FRAMES, runFrame, tossingArm, tossPhase, typingPose,
} from './motion.ts'

describe('running', () => {
  it('moves the foot without jumps, the last step meets the first', () => {
    for (const step of [0, 0.45, 0.9999]) {
      const { x, y } = footAt(step)
      const next = footAt(step + 0.0002)
      assert.ok(Math.hypot(next.x - x, next.y - y) < 1, `step ${step}`)
    }
  })

  it('uses every frame and never leaves their range', () => {
    const frames = new Set(Array.from({ length: 500 }, (_, i) => runFrame(i * 0.1)))
    assert.deepEqual([...frames].sort((a, b) => a - b), Array.from({ length: RUN_FRAMES }, (_, i) => i))
  })
})

describe('limbs', () => {
  it('keep the length of the bones, however far the target is', () => {
    for (const x of [10, 40, 500]) {
      const from = { x: 0, y: 0 }
      const { joint, end } = bendLimb({ from, to: { x, y: 0 }, bone: 25, side: 1 })
      assert.ok(Math.abs(Math.hypot(joint.x, joint.y) - 25) < 0.01)
      assert.ok(Math.abs(Math.hypot(end.x - joint.x, end.y - joint.y) - 25) < 0.01)
    }
  })
})

describe('throwing', () => {
  it('raises the hand before the word and drops it on the keyboard with the word', () => {
    const rest = typingPose({ sinceThrow: 0.6, untilThrow: 0.6 }).lift
    const before = typingPose({ sinceThrow: 1.15, untilThrow: 0.05 }).lift
    const after = typingPose({ sinceThrow: 0.05, untilThrow: 1.15 }).lift
    assert.ok(after < rest && rest < before)
  })

  it('keeps the hand down when nobody has been thrown at', () => {
    const { lift, isFlashing, isTalking } = typingPose({ sinceThrow: Infinity, untilThrow: -5 })
    assert.ok(lift < 0.2)
    assert.deepEqual([isFlashing, isTalking], [false, false])
  })
})

describe('the refusals of the HR', () => {
  it('are in the hand before the throw and gone right after it', () => {
    assert.equal(refusingPose({ sinceThrow: 1, untilThrow: 0.1 }).hasRefusal, true)
    assert.equal(refusingPose({ sinceThrow: 0.1, untilThrow: 1 }).hasRefusal, false)
  })

  it('leave the hand farther in front than it was swung', () => {
    const swung = refusingArm(refusingPose({ sinceThrow: 1, untilThrow: 0.01 }).lift).end
    const thrown = refusingArm(refusingPose({ sinceThrow: 0.05, untilThrow: 1 }).lift).end
    assert.ok(thrown.x > swung.x && thrown.y > swung.y)
  })
})

describe('burnout', () => {
  it('goes from a whole figure to a heap with a laptop in the 1.5 seconds the game gives', () => {
    assert.deepEqual([burnoutPose(0.1).isWhole, burnoutPose(0.1).heap], [true, 0])
    assert.notEqual(burnoutPose(0.85).crumbleFrame, undefined)
    const end = burnoutPose(1.45)
    assert.deepEqual([end.isWhole, end.crumbleFrame, end.heap, end.keepsake], [false, undefined, 1, 1])
  })
})

describe('tossing', () => {
  it('the hand is far ahead at the throw and near the body between the throws', () => {
    assert.equal(tossPhase({ sinceThrow: 0, untilThrow: 0.42 }), 0)
    assert.equal(tossPhase({ sinceThrow: 0.42, untilThrow: 0 }), 1)
    assert.equal(tossPhase({ sinceThrow: 2, untilThrow: 2 }), 0.5)
  })
  it('goes back to the body when there is nobody to throw at', () => assert.equal(tossPhase({ sinceThrow: 5, untilThrow: -1 }), 0.5))
  it('rests before the first throw', () => assert.equal(tossPhase({ sinceThrow: Infinity, untilThrow: 3 }), 0.5))
  it('the bones keep their length on the whole circle', () => {
    for (let phase = 0; phase < 1; phase += 0.05) {
      const { from, joint, end } = tossingArm({ height: -36, rise: 66, arc: 6 }, phase)
      assert.ok(Math.abs(Math.hypot(joint.x - from.x, joint.y - from.y) - Math.hypot(end.x - joint.x, end.y - joint.y)) < 0.01)
    }
  })
})
