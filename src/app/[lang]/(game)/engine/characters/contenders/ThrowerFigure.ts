import type Phaser from 'phaser'
import { BurnableFigure } from '../BurnableFigure.ts'
import type { IFigureState } from '../figure.ts'
import { RADIANS } from '../LayeredFigure.ts'
import { tossAhead, tossPhase, tossingArm } from '../motion.ts'
import type { IThrower, TContender } from './contender.ts'
import {
  CONTENDER_SCALE, THROWERS, TOSS_FRAMES, contenderTorsoKey, faceKey, frameOf, heldKey, holdingKey, keepsakeKey, palmKey, tossingKey,
} from './textures.ts'

const PARTS_WITH_HOLDING_BEHIND = ['legs', 'holding', 'body', 'head', 'tossing', 'held', 'palm'] as const
const PARTS_WITH_HOLDING_OVER_HEAD = ['legs', 'body', 'head', 'holding', 'tossing', 'held', 'palm'] as const
const SHOULDER = { x: -22, y: -78 }
/** The thing appears in the hand on the way back to the body. */
const TAKES_THING_AT = 0.35

interface IOptions { scene: Phaser.Scene, depth: number, id: Exclude<TContender, 'vibeCoder'> }

/** One hand always holds what the contender is proud of, the other throws things on the run. */
export class ThrowerFigure extends BurnableFigure<typeof PARTS_WITH_HOLDING_BEHIND[number]> {
  private readonly id: IOptions['id']
  private readonly thrower: IThrower

  constructor({ scene, depth, id }: IOptions) {
    const names = THROWERS[id].holding.isOverHead ? PARTS_WITH_HOLDING_OVER_HEAD : PARTS_WITH_HOLDING_BEHIND
    super({ scene, depth, names, scale: CONTENDER_SCALE, look: id, keepsake: keepsakeKey(id) })
    this.id = id
    this.thrower = THROWERS[id]
  }

  protected redrawLiving(state: IFigureState) {
    const { id, thrower } = this
    const { legs, holding, body, head, tossing, held, palm } = this.parts
    const isDying = state.damageStage === 2
    const phase = tossPhase(state)
    const lean = thrower.lean.rest + tossAhead(phase) * thrower.lean.ahead
    const placement = this.bodyAt(state, lean + (isDying ? 9 : 0), isDying ? 4 : 0)
    const swing = state.isRunning ? Math.cos(this.stepPhase) * (thrower.holding.swing ?? 0) : 0
    const frame = Math.round(phase * TOSS_FRAMES) % TOSS_FRAMES
    const { end } = tossingArm(thrower.toss, frame / TOSS_FRAMES)

    this.drawLegs(legs, id, state)
    this.attach(this.draw(holding, holdingKey(id, isDying)), placement, SHOULDER).rotation -= swing * RADIANS * state.direction
    this.attach(this.draw(body, contenderTorsoKey(id, state.direction)), placement)
    this.attach(this.draw(head, this.face(state)), placement)
    this.attach(this.draw(tossing, tossingKey(id, frame)), placement)
    if (phase > TAKES_THING_AT) {
      const { x, y, angle } = thrower.held
      this.attach(this.draw(held, heldKey(id)), placement, { x: end.x + x, y: end.y + y })
        // Not mirrored: there are letters on it.
        .setScale(held.scaleY)
        .setRotation(placement.rotation + angle * RADIANS * state.direction)
    }
    this.attach(this.draw(palm, palmKey(id)), placement, end)
  }

  private face({ time, damageStage }: IFigureState) {
    if (damageStage === 2) return faceKey(this.id, damageStage, frameOf(this.thrower.dyingFace, time))
    return faceKey(this.id, damageStage, (time + this.offset) % 2.6 < 0.12 ? 'blink' : 0)
  }
}
