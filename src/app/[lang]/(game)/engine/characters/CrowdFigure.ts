import { BurnableFigure } from './BurnableFigure.ts'
import { armKey, handKey, headKey, laptopKey, lookOf, torsoKey, type TFace } from './crowd.ts'
import type { IFigureOptions, IFigureState } from './figure.ts'
import { RADIANS } from './LayeredFigure.ts'
import { ARM_FRAMES, armFrame, strikingArm, typingPose } from './motion.ts'
import { FIGURE_SCALE, LAPTOP_X } from './parts.ts'

const PART_NAMES = ['legs', 'arm', 'body', 'head', 'laptop', 'hand'] as const

/** An applicant in a hoodie who types on the run. */
export class CrowdFigure extends BurnableFigure<typeof PART_NAMES[number]> {
  constructor({ scene, lookId, depth }: IFigureOptions) {
    super({ scene, depth, names: PART_NAMES, scale: FIGURE_SCALE, look: lookOf(lookId), keepsake: 'ash:laptop' })
  }

  protected redrawLiving(state: IFigureState) {
    const { damageStage, isFurious, direction } = state
    const { legs, arm, body, head, laptop, hand } = this.parts
    const isDying = damageStage === 2
    const pose = typingPose(state)
    const placement = this.bodyAt(state, pose.lean + (isDying ? 9 : 0), isDying ? 4 : 0)
    const skin = isFurious ? 'furious' : this.look
    const frame = armFrame(pose.lift)

    this.drawLegs(legs, 'crowd', state)
    this.attach(this.draw(arm, armKey(this.look, frame)), placement)
    this.attach(this.draw(body, torsoKey(this.look)), placement)
    this.attach(this.draw(head, headKey(this.look, damageStage, this.face(state, pose.isTalking))), placement)
    this.attach(this.draw(laptop, laptopKey(skin, pose.isFlashing)), placement, { x: LAPTOP_X, y: pose.laptopY })
      .setRotation(pose.laptopAngle * RADIANS * direction)
    this.attach(this.draw(hand, handKey(skin)), placement, strikingArm(frame / (ARM_FRAMES - 1)).end)
    if (isFurious) this.blowSteam(state)
  }

  private face({ time, damageStage, isFurious }: IFigureState, isTalking: boolean): TFace {
    if (isFurious) return 'furious'
    if (damageStage === 2) return 'calm'
    if (isTalking) return 'talk'
    return (time + this.offset) % 2.6 < 0.12 ? 'blink' : 'calm'
  }
}
