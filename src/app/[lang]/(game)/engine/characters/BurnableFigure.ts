import type Phaser from 'phaser'
import { burntKey, crumblingKey } from './burnout.ts'
import type { IFigure, IFigureState } from './figure.ts'
import { LayeredFigure } from './LayeredFigure.ts'
import { burnoutPose } from './motion.ts'
import { FIGURE_SCALE } from './parts.ts'

const BURNT_PARTS = ['burnt', 'cracks', 'keepsake', 'ash'] as const
type TBurntPart = typeof BURNT_PARTS[number]

interface IBurnable<TName extends string> {
  scene: Phaser.Scene
  depth: number
  names: readonly TName[]
  scale: number
  look: string
  keepsake: string
}

/** Turns into ash with something left on top of it. */
export abstract class BurnableFigure<TName extends string> extends LayeredFigure<TName | TBurntPart> implements IFigure {
  protected readonly look: string
  private readonly keepsake: string
  /** The cracks, the ash and the puffs are drawn once, in the size of the crowd. */
  private readonly commonScale: number

  constructor({ look, keepsake, names, ...layers }: IBurnable<TName>) {
    super({ ...layers, names: [...names, ...BURNT_PARTS] })
    this.look = look
    this.keepsake = keepsake
    this.commonScale = layers.scale / FIGURE_SCALE
  }

  redraw(state: IFigureState) {
    this.begin(state)
    for (const part of Object.values<Phaser.GameObjects.Image>(this.parts)) part.setAlpha(state.isBlinking ? 0.45 : 1)
    if (state.burntFor === undefined) this.redrawLiving(state)
    else this.redrawBurnt(state, state.burntFor)
  }

  protected abstract redrawLiving(state: IFigureState): void

  protected redrawBurnt({ x, feet }: IFigureState, seconds: number) {
    const { burnt, cracks, ash, keepsake } = this.parts
    const pose = burnoutPose(seconds)
    if (pose.isWhole) this.draw(burnt, burntKey(this.look))
    else if (pose.crumbleFrame !== undefined) this.draw(burnt, crumblingKey(this.look, pose.crumbleFrame))
    if (pose.cracks) this.drawCommon(cracks, `cracks:${pose.cracks}`)
    if (pose.heap) this.stretch(this.drawCommon(ash, 'ash'), 0.55 + pose.heap * 0.45, pose.heap)
    // Not mirrored: there may be letters on it.
    if (pose.keepsake) this.stretch(this.draw(keepsake, this.keepsake), pose.keepsake, pose.keepsake).setScale(keepsake.scaleY)
    for (const part of [burnt, cracks, ash, keepsake]) part.setPosition(x + pose.shake, feet).setRotation(0)
    if (pose.dust > 0 && pose.dust < 1) {
      this.puff({ x, y: feet }, { x: 60 + pose.dust * 50, y: -14 - pose.dust * 14, size: (1 - pose.dust) * 1.3 * this.commonScale })
    }
  }

  private drawCommon(part: Phaser.GameObjects.Image, key: string) {
    return this.stretch(this.draw(part, key), this.commonScale, this.commonScale)
  }
}
