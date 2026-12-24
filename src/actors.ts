import Phaser from 'phaser'
import { APPLICANT, HR as HR_NUMBERS, PLATFORMS, PLAYER_RAGE, RAGE } from './config.ts'
import { hrStats, startingStats, type Stats, type Upgrade } from './upgrades.ts'
import { chanceIn, nextStep, paperStage, redness } from './rules.ts'
import { hrKey, place, sheetKey } from './textures.ts'

export type Zone = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.Body }

/** What applicants and the HR share: an invisible physical box, running, a double jump. */
export abstract class Actor {
  readonly box: Zone
  readonly name: string
  readonly scene: Phaser.Scene
  dir: 1 | -1 = 1
  jumpsLeft = 0
  dropUntil = 0
  nextShot = 0
  /** Being knocked back: the actor does not steer until this moment. */
  stunnedUntil = 0
  untouchableUntil = 0
  /** Words bounce back until this moment. */
  shieldUntil = 0
  /** Bot plans: whom to fight, where to stand and when to think again. */
  target?: Actor
  offset = 0
  goal = { x: 2400, y: 900 }
  nextThought = 0
  nextSkill = 0
  level = 1
  /** Rivals burnt out since the last level. */
  experience = 0
  nextHeal = 0
  /** Seconds with the offer that others still remember. */
  envied = 0
  readonly taken = new Map<string, number>()
  readonly voice = 170 + Math.random() * 260

  constructor(scene: Phaser.Scene, name: string, x: number, y: number, w: number, h: number) {
    this.scene = scene
    this.name = name
    this.box = scene.physics.add.existing(scene.add.zone(x, y, w, h)) as Zone
    this.box.setData('actor', this)
    this.box.body.setCollideWorldBounds(true).setMaxVelocityY(1100)
  }

  /** Length of the current frame in seconds. */
  static step = 1 / 60

  abstract readonly speed: number
  abstract readonly stats: Stats
  abstract health: number
  abstract redraw(time: number): void

  get maxHealth() { return this.stats.health }

  /** Takes an upgrade; a bigger health comes already filled. */
  improve({ id, apply }: Upgrade) {
    const before = this.stats.health
    apply(this.stats)
    this.taken.set(id, (this.taken.get(id) ?? 0) + 1)
    if (this.health > 0) this.health += this.stats.health - before
  }

  get x() { return this.box.x }
  get y() { return this.box.y }
  get feet() { return this.box.y + this.box.height / 2 }
  get grounded() { return this.box.body.blocked.down || this.box.body.touching.down }

  run(side: number, time: number) {
    if (time < this.stunnedUntil) return
    this.box.body.setVelocityX(side * this.speed)
    if (side) this.dir = side > 0 ? 1 : -1
  }

  jump() {
    if (this.grounded) this.jumpsLeft = this.stats.airJumps
    else if (this.jumpsLeft > 0) this.jumpsLeft--
    else return false
    this.box.body.setVelocityY(-(this.grounded ? APPLICANT.jump : APPLICANT.secondJump))
    return true
  }

  drop(time: number) { if (this.grounded) this.dropUntil = time + 0.25 }

  knock(side: number, time: number, force: number) {
    this.stunnedUntil = time + 0.18
    this.box.body.setVelocity(side * force, -force * 0.7)
  }

  private happens(chance: number) { return Math.random() < chanceIn(chance, Actor.step) }

  /** Runs towards a point, climbs card by card and drops down through the cards. */
  goTo(x: number, y: number, time: number) {
    const dy = y - this.y, body = this.box.body
    let goal = x
    if (dy < -150) {
      const step = nextStep(PLATFORMS, this.x, this.feet, x)
      if (step) {
        goal = step.goal
        const under = this.x > step.x + 20 && this.x < step.x + step.w - 20
        if (under && this.grounded && this.happens(0.15)) this.jump()
      }
      if (!this.grounded && this.jumpsLeft > 0 && body.velocity.y > -80) this.jump()
    }
    else if (dy > 120 && this.grounded && this.happens(0.08)) this.drop(time)
    const dx = goal - this.x
    this.run(Math.abs(dx) > 26 ? Math.sign(dx) : 0, time)
  }

  destroy() { this.box.destroy() }
}

export class Applicant extends Actor {
  readonly stats: Stats = startingStats()
  readonly isPlayer: boolean
  health: number = APPLICANT.health
  burntUntil = 0
  furiousUntil = 0
  furious = false
  burnouts = 0
  private readonly sheet: string
  private readonly parts: Record<'wave' | 'legs' | 'body' | 'laptop', Phaser.GameObjects.Image>
  private readonly phase = Math.random() * 10

  constructor(scene: Phaser.Scene, name: string, sheet: string, x: number, y: number, isPlayer: boolean) {
    super(scene, name, x, y, 62, 146)
    this.sheet = sheet
    this.isPlayer = isPlayer
    if (!isPlayer) this.stats.speed = Phaser.Math.Between(APPLICANT.botSpeed[0], APPLICANT.botSpeed[1])
    const part = (key: string, depth: number) => place(scene.add.image(x, 0, key), key).setDepth(depth + (isPlayer ? 20 : 0))
    this.parts = { wave: part('wave', 10), legs: part('legs:stand', 10), body: part(sheetKey(sheet, 0, 1), 11), laptop: part('laptop', 12) }
  }

  get speed() { return this.stats.speed * (!this.furious ? 1 : this.isPlayer ? PLAYER_RAGE.speed : RAGE.speed) }
  get burnt() { return this.burntUntil > 0 }

  redraw(time: number) {
    const { wave, legs, body, laptop } = this.parts, { velocity } = this.box.body
    const running = Math.abs(velocity.x) > 20, step = time * 11 + this.phase
    for (const part of [wave, legs, laptop]) part.setVisible(!this.burnt)
    for (const part of [wave, legs, body]) this.furious && !this.burnt ? part.setTint(0xff6a5c) : part.clearTint()
    if (this.burnt) {
      place(body, 'ball').setPosition(this.x, this.feet).setRotation(0)
      return
    }
    place(legs, !this.grounded ? 'legs:jump' : running ? Math.sin(step) > 0 ? 'legs:runA' : 'legs:runB' : 'legs:stand')
    place(body, sheetKey(this.sheet, paperStage(this.health / this.maxHealth * 100), this.dir))
    const bounce = running && this.grounded ? Math.abs(Math.sin(step)) * 5 : 0
    const tilt = Phaser.Math.Clamp(velocity.x / 3200, -0.12, 0.12) + (running ? Math.sin(step) * 0.04 : 0)
    const alpha = time < this.untouchableUntil && Math.sin(time * 40) > 0 ? 0.45 : 1
    for (const part of [wave, legs, body, laptop]) part.setPosition(this.x, this.feet - (part === legs ? 0 : bounce)).setRotation(part === legs ? 0 : tilt).setAlpha(alpha)
    for (const part of [wave, legs, laptop]) part.setFlipX(this.dir < 0)
    wave.setRotation(tilt + Math.sin(time * 14 + this.phase) * 0.05)
  }

  destroy() {
    super.destroy()
    for (const part of Object.values(this.parts)) part.destroy()
  }
}

export class Recruiter extends Actor {
  readonly stats: Stats = hrStats()
  health: number = HR_NUMBERS.health
  holds = true
  private readonly image: Phaser.GameObjects.Image

  constructor(scene: Phaser.Scene) {
    super(scene, 'HR', 2400, 990, 74, 146)
    this.image = place(scene.add.image(0, 0, hrKey(0, true, 'stand')), hrKey(0, true, 'stand')).setDepth(18)
  }

  get speed() { return this.stats.speed * (this.holds ? 1 : HR_NUMBERS.angrySpeed / HR_NUMBERS.speed) }

  redraw(time: number) {
    const mood = this.holds ? redness(this.health / this.maxHealth * 100) : 4, { velocity } = this.box.body
    const running = Math.abs(velocity.x) > 20
    const pose = !running ? 'stand' : Math.sin(time * 14) > 0 ? 'runA' : 'runB'
    place(this.image, hrKey(mood, this.holds, pose))
    const shake = mood === 4 ? Math.sin(time * 70) * 2 : 0
    this.image.setPosition(this.x + shake, this.feet - (running ? Math.abs(Math.sin(time * 14)) * 5 : 0)).setRotation(Phaser.Math.Clamp(velocity.x / 3200, -0.1, 0.1))
  }
}
