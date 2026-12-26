import Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import { Actor, Applicant, Recruiter } from './actors.ts'
import { CONTENDER_IDS } from './characters/contenders/contender.ts'
import { thrownBy, turnInFlight } from './characters/contenders/thrown.ts'
import { VIEW, WORLD } from './config.ts'
import { clamp, distance } from './geometry.ts'
import { addFloors, drawMap } from './map.ts'
import { randomBetween, randomElement } from './random.ts'
import { bubbleKey, place } from './textures.ts'

const CROWD = 14
const LONGEST_FRAME_MS = 50
/** The menu covers the left side, so the HR runs to the right of the middle. */
const MENU_SHIFT = 290
const ZOOM = 1.5
const BACKGROUND = '#7ccbf2'
const SECTION_COLOR = '#69bce6'
const THROWING_DISTANCE = 700
const FLIGHT_MS = 1100
/** Who is close slows down to the pace of the HR and starts again late: otherwise the legs stop and start several times a second. */
const PACE = { distance: 160, slowest: 60, stopAt: 30, startAt: 100 }

/** Behind the menu the HR runs away with the offer and the crowd runs after. Silent, nobody burns out. */
export class MenuBackground extends Phaser.Scene {
  private readonly texts: TGameTexts
  private seconds = 0
  private nextHop = 0
  private hr!: Recruiter
  /** Where the HR last stood: a jump on the spot must not send the crowd up and down. */
  private hrLevel = 0
  private crowd: Applicant[] = []
  private readonly standing = new Set<Applicant>()
  private readonly topSpeeds = new Map<Applicant, number>()
  private offer!: Phaser.GameObjects.Image

  constructor(texts: TGameTexts) {
    super('menu-background')
    this.texts = texts
  }

  create() {
    drawMap(this, this.texts, SECTION_COLOR)
    this.hr = new Recruiter(this)
    this.crowd = Array.from({ length: CROWD }, (_, i) => this.addApplicant(i))
    this.offer = place(this.add.image(0, 0, 'offer'), 'offer').setDepth(36)
    addFloors(this, [this.hr.hitbox, ...this.crowd.map(({ hitbox }) => hitbox)], () => this.seconds)
    this.cameras.main
      .setBackgroundColor(BACKGROUND)
      .setZoom(ZOOM)
      .setBounds(-VIEW.width, 0, WORLD.width + VIEW.width, WORLD.height)
      .startFollow(this.hr.hitbox, false, 0.08, 0.15, MENU_SHIFT, 0)
    this.events.on('postupdate', this.redraw, this)
    this.events.once('shutdown', () => this.events.off('postupdate', this.redraw, this))
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.redraw()
      this.scene.pause()
    }
  }

  update(_: number, frameMs: number) {
    Actor.frameSeconds = Math.min(frameMs, LONGEST_FRAME_MS) / 1000
    this.seconds += Actor.frameSeconds
    if (this.hr.isGrounded && !this.hr.isRunning && this.seconds > this.nextHop) this.hop()
    if (distance(this.hr, this.hr.destination) < PACE.distance) this.hr.nextThought = 0
    this.hr.runAwayFrom(this.crowd, this.seconds)
    if (this.hr.isGrounded || !this.hrLevel) this.hrLevel = this.hr.y
    for (const applicant of this.crowd) {
      this.chase(applicant)
      if (this.seconds >= applicant.nextShot && distance(applicant, this.hr) < THROWING_DISTANCE) this.throwThing(applicant)
    }
  }

  private chase(applicant: Applicant) {
    const topSpeed = this.topSpeeds.get(applicant) ?? applicant.stats.speed
    this.topSpeeds.set(applicant, topSpeed)
    const targetX = this.hr.x + applicant.offset
    const left = Math.abs(targetX - applicant.x)
    const isClimbing = this.hrLevel < applicant.y - 150
    if (left < PACE.stopAt) this.standing.add(applicant)
    if (left > PACE.startAt || isClimbing) this.standing.delete(applicant)
    applicant.stats.speed = isClimbing ? topSpeed : clamp(topSpeed * left / PACE.distance, PACE.slowest, topSpeed)
    applicant.goTo(this.standing.has(applicant) ? applicant.x : targetX, this.hrLevel, this.seconds)
  }

  /** The HR never stands still here: the chase has to look like one. */
  private hop() {
    this.nextHop = this.seconds + 0.4
    this.hr.nextThought = 0
    this.hr.jump()
  }

  private addApplicant(index: number) {
    const applicant = new Applicant({
      scene: this,
      name: '',
      lookId: String(index),
      // The last ones are drawn over the others.
      contender: CONTENDER_IDS[CROWD - 1 - index],
      x: this.hr.x + randomBetween([-900, 900]),
      y: this.hr.y - randomBetween([0, 500]),
      isPlayer: false,
    })
    applicant.offset = randomBetween([-300, 300])
    applicant.nextShot = this.seconds + randomBetween([0.5, 4])
    return applicant
  }

  private throwThing(applicant: Applicant) {
    applicant.nextShot = this.seconds + randomBetween([2.5, 6])
    applicant.lastThrow = this.seconds
    const isLeft = this.hr.x < applicant.x
    const { contender } = applicant
    const key = contender ? thrownBy(contender, this.texts).key : bubbleKey(randomElement(this.texts.pitches), isLeft ? 1 : -1)
    const thing = place(this.add.image(applicant.x, applicant.y - 20, key), key).setDepth(30)
    if (!contender) thing.setScale(thing.scale * 0.7)
    this.tweens.add({
      targets: thing,
      x: this.hr.x,
      y: this.hr.y,
      duration: FLIGHT_MS,
      onUpdate: ({ progress }) => { if (contender) thing.setAngle(turnInFlight(contender, progress * FLIGHT_MS / 1000, isLeft ? -1 : 1)) },
      onComplete: () => thing.destroy(),
    })
  }

  private redraw() {
    for (const actor of [this.hr, ...this.crowd]) actor.redraw(this.seconds)
    this.offer.setPosition(this.hr.x, this.hr.feet - 190)
  }
}
