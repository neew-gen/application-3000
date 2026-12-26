import Phaser from 'phaser'
import type { Arena } from '../Arena.ts'
import { PLATFORMS } from '../config.ts'
import { angleBetween, clamp, distance, type IPoint } from '../geometry.ts'

/** Closer than this to the pointer the player stands still. Half the way to the next row of cards, up and down. */
const CLOSE = { x: 45, y: 120 }
/** And runs again only from here: at one border the legs would start and stop all the time. */
const FAR_AGAIN = 85
/** How far a platform may be to jump on it. */
const REACH = { side: 350, up: 300 }
/** The hand on the desk moves the mouse a little while the player runs by the keys. */
const NUDGE = 60

const INK = 0x221c26
const GREEN = 0x4fd675
const ARROW = [[30, 0], [2, -28], [2, -12], [-26, -12], [-26, 12], [2, 12], [2, 28]].map(([x, y]) => new Phaser.Math.Vector2(x, y))

/** The player goes where the pointer is: runs, jumps up and drops down without a click. */
export class MouseLead {
  private readonly arena: Arena
  private pointer?: IPoint
  private restingAt?: IPoint
  private isStanding = true
  private readonly arrow: Phaser.GameObjects.Graphics

  constructor(arena: Arena) {
    this.arena = arena
    this.arrow = arena.add.graphics().setScrollFactor(0).setDepth(95).setVisible(false)
    this.arrow.fillStyle(GREEN).lineStyle(7, INK).fillPoints(ARROW, true).strokePoints(ARROW, true, true)
    arena.events.once('shutdown', () => arena.input.setDefaultCursor(''))
  }

  /** Instead of the small pointer of the system: big and turned to where the player goes. */
  redraw() {
    const isLeading = !!this.pointer && !this.restingAt
    if (isLeading !== this.arrow.visible) this.arena.input.setDefaultCursor(isLeading ? 'none' : '')
    this.arrow.setVisible(isLeading)
    if (!this.pointer) return
    const { player, cameras } = this.arena
    const from = { x: player.x - cameras.main.scrollX, y: player.y - cameras.main.scrollY }
    this.arrow.setPosition(this.pointer.x, this.pointer.y).setRotation(angleBetween(from, this.pointer))
  }

  /** A point on the screen, not in the world: the camera moves and the pointer does not. */
  moveTo(point: IPoint) {
    this.pointer = point
    if (this.restingAt && distance(point, this.restingAt) > NUDGE) this.restingAt = undefined
  }

  giveWayToKeys() { this.restingAt = this.pointer }

  side(): -1 | 0 | 1 {
    const { x } = this.shift
    this.isStanding = Math.abs(x) < (this.isStanding ? FAR_AGAIN : CLOSE.x)
    if (this.isStanding) return 0
    return x < 0 ? -1 : 1
  }

  /** Without a card to stand on there is no point in jumping on the spot. */
  get wantsUp() { return this.shift.y < -CLOSE.y && this.hasCardOnTheWay() }
  get isBelow() { return this.shift.y > CLOSE.y }

  private hasCardOnTheWay() {
    const { x: from, feet } = this.arena.player
    const to = from + clamp(this.shift.x, -REACH.side, REACH.side)
    const [left, right] = [Math.min(from, to) - CLOSE.x, Math.max(from, to) + CLOSE.x]
    return PLATFORMS.some(({ x, y, width }) => y < feet && y > feet - REACH.up && x < right && x + width > left)
  }

  private get shift(): IPoint {
    const { player, cameras } = this.arena
    if (!this.pointer || this.restingAt) return { x: 0, y: 0 }
    return { x: this.pointer.x + cameras.main.scrollX - player.x, y: this.pointer.y + cameras.main.scrollY - player.y }
  }
}
