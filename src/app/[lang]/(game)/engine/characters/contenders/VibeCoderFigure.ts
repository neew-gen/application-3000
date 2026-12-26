import type Phaser from 'phaser'
import { BurnableFigure } from '../BurnableFigure.ts'
import type { IFigureState } from '../figure.ts'
import { RADIANS, type IBody } from '../LayeredFigure.ts'
import { burnoutPose, ease, mix, recoilPose } from '../motion.ts'
import {
  CONTENDER_SCALE, LAPTOP_HEIGHT, STINK_FRAMES, contenderTorsoKey, faceKey, frameOf, keepsakeKey, laptopFrame, stinkKey, tokenKey,
  typingArmKey, vibeLaptopKey,
} from './textures.ts'
import { TOKEN_KINDS } from './things.ts'
import { VIBE_CODER } from './vibeCoder.ts'

const BACK_TOKENS = ['back0', 'back1', 'back2', 'back3', 'back4', 'back5'] as const
const FRONT_TOKENS = ['front0', 'front1', 'front2', 'front3', 'front4', 'front5'] as const
const PART_NAMES = ['stink', ...BACK_TOKENS, 'legs', 'far', 'body', 'near', 'head', 'laptop', ...FRONT_TOKENS] as const
const STINK = { frames: STINK_FRAMES, seconds: 2.1 }
const ORBIT = { radius: 92, height: -196, tilt: 18 }

/** Does nothing himself: the laptop spits tokens, he only shakes. Stinks, even as ash. */
export class VibeCoderFigure extends BurnableFigure<typeof PART_NAMES[number]> {
  constructor(scene: Phaser.Scene, depth: number) {
    super({ scene, depth, names: PART_NAMES, scale: CONTENDER_SCALE, look: 'vibeCoder', keepsake: keepsakeKey('vibeCoder') })
  }

  protected redrawLiving(state: IFigureState) {
    const { time, x, feet, damageStage, direction } = state
    const { stink, legs, far, body, near, head, laptop } = this.parts
    const isDying = damageStage === 2
    const pose = recoilPose(state)
    const shake = Math.sin(time * 50) * 1.2
    const placement = this.bodyAt(state, pose.lean + (isDying ? 9 : 0), isDying ? 4 : 0)
    const upright = { x, y: placement.y, rotation: 0 }
    const frame = laptopFrame(pose.laptopX)
    const face = isDying ? VIBE_CODER.dyingFace : VIBE_CODER.face

    this.draw(stink, stinkKey('head', frameOf(STINK, time))).setPosition(x, feet).setRotation(0)
    this.drawLegs(legs, 'vibeCoder', state)
    this.attach(this.draw(far, typingArmKey('far', frame)), placement)
    this.attach(this.draw(body, contenderTorsoKey('vibeCoder', direction)), placement)
    this.attach(this.draw(near, typingArmKey('near', frame)), placement)
    this.attach(this.draw(head, faceKey('vibeCoder', damageStage, frameOf(face, time))), placement)
    this.attach(this.draw(laptop, vibeLaptopKey(pose.isFlashing)), placement, { x: pose.laptopX + shake, y: LAPTOP_HEIGHT + shake })
      .setRotation(pose.laptopAngle * RADIANS * direction)
    this.circleTokens(upright, time, isDying)
    if (isDying) this.dropTokens(upright, time)
  }

  protected override redrawBurnt(state: IFigureState, seconds: number) {
    super.redrawBurnt(state, seconds)
    const { isWhole, keepsake } = burnoutPose(seconds)
    if (!isWhole && !keepsake) return
    this.draw(this.parts.stink, stinkKey(isWhole ? 'head' : 'ash', frameOf(STINK, state.time))).setPosition(state.x, state.feet).setRotation(0)
  }

  /** Half of them is lost when he is about to burn out, the rest slows down. */
  private circleTokens(body: IBody, time: number, isDying: boolean) {
    for (let i = 0; i < FRONT_TOKENS.length; i += isDying ? 2 : 1) {
      const angle = time * (isDying ? 1.1 : 1.9) + i * Math.PI / 3
      const part = this.parts[Math.sin(angle) > 0 ? FRONT_TOKENS[i] : BACK_TOKENS[i]]
      const y = ORBIT.height + Math.sin(angle) * ORBIT.tilt + Math.sin(time * 4 + i) * 5
      this.attach(this.draw(part, tokenKey(i % TOKEN_KINDS)), body, { x: Math.cos(angle) * ORBIT.radius, y })
    }
  }

  private dropTokens(body: IBody, time: number) {
    for (const [i, name] of ([BACK_TOKENS[1], BACK_TOKENS[3], BACK_TOKENS[5]] as const).entries()) {
      const share = (time * 0.75 + i / 3) % 1
      const fallen = Math.min(1, share / 0.55)
      const bounce = share > 0.55 ? Math.abs(Math.sin((share - 0.55) / 0.45 * Math.PI * 2)) * 14 * (1 - share) : 0
      const place = { x: -84 - share * 26, y: mix(-190, -3, ease(fallen)) - bounce }
      const part = this.attach(this.draw(this.parts[name], tokenKey(i, true)), body, place)
      part.setRotation(-share * 260 * RADIANS)
      if (share > 0.8) part.setAlpha(part.alpha * (1 - share) / 0.2)
    }
  }
}
