import Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import { Actor, Applicant, Recruiter } from './actors.ts'
import { VIEW, WORLD } from './config.ts'
import { distance } from './geometry.ts'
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

/** Behind the menu the HR runs away with the offer and the crowd runs after. Silent, nobody burns out. */
export class MenuBackground extends Phaser.Scene {
  private readonly texts: TGameTexts
  private seconds = 0
  private nextHop = 0
  private hr!: Recruiter
  private crowd: Applicant[] = []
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
    this.hr.runAwayFrom(this.crowd, this.seconds)
    for (const applicant of this.crowd) {
      applicant.goTo(this.hr.x + applicant.offset, this.hr.y, this.seconds)
      if (this.seconds >= applicant.nextShot && distance(applicant, this.hr) < THROWING_DISTANCE) this.throwWord(applicant)
    }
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
      sheetId: String(index % this.texts.sheets.length),
      x: this.hr.x + randomBetween([-900, 900]),
      y: this.hr.y - randomBetween([0, 500]),
      isPlayer: false,
    })
    applicant.offset = randomBetween([-300, 300])
    applicant.nextShot = this.seconds + randomBetween([0.5, 4])
    return applicant
  }

  private throwWord(applicant: Applicant) {
    applicant.nextShot = this.seconds + randomBetween([2.5, 6])
    const isLeft = this.hr.x < applicant.x
    const key = bubbleKey(randomElement(this.texts.pitches), isLeft ? 1 : -1)
    const word = place(this.add.image(applicant.x, applicant.y - 20, key), key).setDepth(30)
    word.setScale(word.scale * 0.7)
    this.tweens.add({ targets: word, x: this.hr.x, y: this.hr.y, duration: 1100, onComplete: () => word.destroy() })
  }

  private redraw() {
    for (const actor of [this.hr, ...this.crowd]) actor.redraw(this.seconds)
    this.offer.setPosition(this.hr.x, this.hr.feet - 200)
  }
}
