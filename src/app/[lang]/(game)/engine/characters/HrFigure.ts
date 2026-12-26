import type Phaser from 'phaser'
import type { IMovement } from './figure.ts'
import { CUP_FRAMES, HR_FIGURE_SCALE, hrArmKey, hrCupKey, hrHandKey, hrHeadKey, hrTorsoKey, type THrFace } from './hr.ts'
import { LayeredFigure, RADIANS } from './LayeredFigure.ts'
import { ARM_FRAMES, armFrame, refusingArm, refusingPose } from './motion.ts'

const PART_NAMES = ['legs', 'arm', 'cup', 'body', 'head', 'refusal', 'hand'] as const
const SHAKE_BY_REDNESS = [0, 0, 0, 0.7, 2]

/** The HR never lets go of the coffee and throws the resumes back. */
export class HrFigure extends LayeredFigure<typeof PART_NAMES[number]> {
  constructor(scene: Phaser.Scene, depth: number) {
    super({ scene, depth, names: PART_NAMES, scale: HR_FIGURE_SCALE })
  }

  redraw(movement: IMovement, redness: number) {
    const { time, direction } = movement
    const { legs, arm, cup, body, head, refusal, hand } = this.parts
    const pose = refusingPose(movement)
    this.begin(movement)
    const frame = armFrame(pose.lift)
    const { end: palm } = refusingArm(frame / (ARM_FRAMES - 1))
    const shaken = { ...movement, x: movement.x + Math.sin(time * 70) * SHAKE_BY_REDNESS[redness] }
    const placement = this.bodyAt(shaken, pose.lean)
    const cupTurn = (time * (redness < 3 ? 0.55 : 1.5)) % 1

    this.drawLegs(legs, 'hr', shaken)
    this.attach(this.draw(arm, hrArmKey(frame)), placement)
    this.attach(this.draw(cup, hrCupKey(redness, Math.floor(cupTurn * CUP_FRAMES))), placement)
    this.attach(this.draw(body, hrTorsoKey(direction)), placement)
    this.attach(this.draw(head, hrHeadKey(redness, this.face(time, redness))), placement)
    if (pose.hasRefusal) {
      this.attach(this.draw(refusal, 'hr-refusal'), placement, { x: palm.x + 16, y: palm.y - 20 })
        .setScale(refusal.scaleY)
        .setRotation(placement.rotation + 8 * RADIANS * direction)
    }
    this.attach(this.draw(hand, hrHandKey(redness)), placement, palm)
    if (redness === 4) this.blowSteam(shaken)
  }

  private face(time: number, redness: number): THrFace {
    const isNervous = redness > 0 && redness < 4 && (time * 1.3) % 1 < 0.45
    if (isNervous && Math.abs(Math.sin(time * 38)) > 0.5) return 'twitch'
    return redness < 4 && (time + this.offset) % 2.6 < 0.12 ? 'blink' : 'calm'
  }
}
