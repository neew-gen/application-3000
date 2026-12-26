import type Phaser from 'phaser'
import { clamp, type IPoint } from '../geometry.ts'
import { drawPart, type IMovement } from './figure.ts'
import { STANDING_HEIGHT, runFrame, runningHeight } from './motion.ts'
import { legsKey } from './parts.ts'

type TPart = Phaser.GameObjects.Image
export interface IBody extends IPoint { rotation: number }

interface ILayers<TName extends string> { scene: Phaser.Scene, depth: number, names: readonly TName[], scale: number }

export const RADIANS = Math.PI / 180

/** Put together from pictures drawn at the start: the game only moves them. Every picture is drawn around the feet or its own handle. */
export abstract class LayeredFigure<TName extends string> {
  readonly parts: Record<TName | 'leftPuff' | 'rightPuff', TPart>
  protected readonly offset = Math.random() * 10
  protected stepPhase = this.offset
  private readonly scale: number
  private lastTime = 0
  private direction = 1

  constructor({ scene, depth, names, scale }: ILayers<TName>) {
    this.scale = scale
    // One depth for all the parts: otherwise the head of a person behind would be over the hands of a person in front.
    const parts = ['leftPuff', 'rightPuff', ...names]
      .map(name => [name, scene.add.image(0, 0, 'puff').setDepth(depth).setVisible(false)])
    this.parts = Object.fromEntries(parts)
  }

  hide() {
    for (const part of Object.values<TPart>(this.parts)) part.setVisible(false)
  }

  protected begin({ time, velocityX, direction }: IMovement) {
    this.direction = direction
    this.stepPhase += clamp(time - this.lastTime, 0, 0.1) * clamp(Math.abs(velocityX) / 22, 8, 18)
    this.lastTime = time
    this.hide()
  }

  /** Not flipX: it mirrors a picture around its own middle, not around the person. */
  protected draw(part: TPart, key: string) {
    drawPart(part, key, 1)
    return part.setScale(part.scaleX * this.direction, part.scaleY).setVisible(true)
  }

  protected drawLegs(part: TPart, owner: string, { x, feet, isGrounded, isRunning }: IMovement) {
    const runningPose = isRunning ? runFrame(this.stepPhase) : 'stand'
    this.draw(part, legsKey(owner, isGrounded ? runningPose : 'jump')).setPosition(x, feet).setRotation(0)
  }

  /** lean: degrees forward, sink: how much lower than usual. */
  protected bodyAt({ x, feet, isGrounded, isRunning }: IMovement, lean: number, sink = 0): IBody {
    const height = (isRunning && isGrounded ? runningHeight(this.stepPhase) : STANDING_HEIGHT) + sink
    return { x, y: feet + height * this.scale, rotation: (lean + (isRunning ? 4 : 0)) * RADIANS * this.direction }
  }

  protected attach(part: TPart, { x, y, rotation }: IBody, place: IPoint = { x: 0, y: 0 }) {
    const placeX = place.x * this.direction * this.scale
    const placeY = place.y * this.scale
    const cos = Math.cos(rotation)
    const sin = Math.sin(rotation)
    return part.setPosition(x + placeX * cos - placeY * sin, y + placeX * sin + placeY * cos).setRotation(rotation)
  }

  protected stretch(part: TPart, width: number, height: number) { return part.setScale(part.scaleX * width, part.scaleY * height) }

  protected blowSteam({ x, feet, time }: IMovement) {
    const share = ((time + this.offset) * 1.7) % 1
    const size = share < 0.25 ? share / 0.25 : 1.25 - share
    this.puff({ x, y: feet }, { x: 80 + share * 30, y: -158 - share * 18, size: size * 0.95 })
  }

  protected puff(at: IPoint, { x, y, size }: IPoint & { size: number }) {
    const { leftPuff, rightPuff } = this.parts
    for (const [part, side] of [[leftPuff, -1], [rightPuff, 1]] as const) {
      this.stretch(this.draw(part, 'puff'), size, size).setRotation(0)
      part.setPosition(at.x + side * x * this.scale, at.y + y * this.scale)
    }
  }
}
