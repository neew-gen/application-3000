import type Phaser from 'phaser'
import type { TDirection, THrPose, TLegsPose } from './art.ts'
import { APPLICANT, CONTENDERS, HR as HR_NUMBERS, PLATFORMS, PLAYER_RAGE, RAGE } from './config.ts'
import { clamp, distance, type IPoint } from './geometry.ts'
import { randomBetween, randomInteger } from './random.ts'
import { chancePerFrame, damageStage, nextPlatform, redness } from './rules.ts'
import { hrKey, place, sheetKey } from './textures.ts'
import { hrStats, startingStats, type IUpgrade, type TStats } from './upgrades.ts'

export type TPhysicsZone = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.Body }

const RUNNING_SPEED = 20
const FURIOUS_TINT = 0xff6a5c

interface IActorOptions { scene: Phaser.Scene, name: string, x: number, y: number, width: number, height: number }

export abstract class Actor {
  static frameSeconds = 1 / 60

  readonly hitbox: TPhysicsZone
  readonly name: string
  readonly scene: Phaser.Scene
  direction: TDirection = 1
  jumpsLeft = 0
  dropUntil = 0
  nextShot = 0
  stunnedUntil = 0
  untouchableUntil = 0
  shieldUntil = 0
  target?: Actor
  offset = 0
  destination = { x: 2400, y: 900 }
  nextThought = 0
  nextSkill = 0
  level = 1
  experience = 0
  nextHeal = 0
  envySeconds = 0
  readonly figureScale: number = 1
  readonly takenUpgrades = new Map<string, number>()
  readonly voicePitch = 170 + Math.random() * 260

  abstract readonly speed: number
  abstract readonly stats: TStats
  abstract health: number

  constructor({ scene, name, x, y, width, height }: IActorOptions) {
    this.scene = scene
    this.name = name
    this.hitbox = scene.physics.add.existing(scene.add.zone(x, y, width, height)) as TPhysicsZone
    this.hitbox.setData('actor', this)
    this.hitbox.body.setCollideWorldBounds(true).setMaxVelocityY(1100)
  }

  abstract redraw(time: number): void

  get x() { return this.hitbox.x }
  get y() { return this.hitbox.y }
  get feet() { return this.hitbox.y + this.hitbox.height / 2 }
  get maxHealth() { return this.stats.health }
  get healthPercent() { return this.health / this.maxHealth * 100 }
  get isGrounded() { return this.hitbox.body.blocked.down || this.hitbox.body.touching.down }
  get isRunning() { return Math.abs(this.hitbox.body.velocity.x) > RUNNING_SPEED }

  applyUpgrade({ id, apply }: IUpgrade) {
    const maxHealthBefore = this.maxHealth
    apply(this.stats)
    this.takenUpgrades.set(id, (this.takenUpgrades.get(id) ?? 0) + 1)
    if (this.health > 0) this.health += this.maxHealth - maxHealthBefore
  }

  run(side: number, time: number) {
    if (time < this.stunnedUntil) return
    this.hitbox.body.setVelocityX(side * this.speed)
    if (side) this.direction = side > 0 ? 1 : -1
  }

  jump() {
    if (this.isGrounded) this.jumpsLeft = this.stats.airJumps
    else if (this.jumpsLeft > 0) this.jumpsLeft--
    else return false
    this.hitbox.body.setVelocityY(-(this.isGrounded ? APPLICANT.jump : APPLICANT.secondJump))
    return true
  }

  knock(side: number, time: number, force: number) {
    this.stunnedUntil = time + 0.18
    this.hitbox.body.setVelocity(side * force, -force * 0.7)
  }

  goTo(x: number, y: number, time: number) {
    const heightDifference = y - this.y
    const isTargetAbove = heightDifference < -150
    const isTargetBelow = heightDifference > 120
    const nextX = isTargetAbove ? this.climbTowards(x) : x
    if (isTargetBelow && this.isGrounded && this.happens(0.08)) this.dropUntil = time + 0.25

    const distanceX = nextX - this.x
    this.run(Math.abs(distanceX) > 26 ? Math.sign(distanceX) : 0, time)
  }

  runAwayFrom(hunters: Actor[], time: number) {
    if (time >= this.nextThought) {
      this.destination = this.chooseEscape(hunters)
      this.nextThought = time + randomBetween([1.8, 3.2])
    }
    this.goTo(this.destination.x, this.destination.y, time)
  }

  destroy() { this.hitbox.destroy() }

  private chooseEscape(hunters: Actor[]): IPoint {
    const spots = PLATFORMS
      .map(({ x, y, width }) => ({ x: x + width * randomBetween([0.25, 0.75]), y: y - 73 }))
      .filter(spot => distance(spot, this) > 250 && distance(spot, this) < 1300)
      .map(spot => ({ ...spot, freeSpace: Math.min(900, ...hunters.map(hunter => distance(spot, hunter))) + Math.random() * 300 }))
    return spots.sort((a, b) => b.freeSpace - a.freeSpace)[0]
  }

  private climbTowards(targetX: number) {
    const platform = nextPlatform({ platforms: PLATFORMS, x: this.x, feet: this.feet, targetX })
    if (platform) {
      const isUnderPlatform = this.x > platform.x + 20 && this.x < platform.x + platform.width - 20
      if (isUnderPlatform && this.isGrounded && this.happens(0.15)) this.jump()
    }
    if (!this.isGrounded && this.jumpsLeft > 0 && this.hitbox.body.velocity.y > -80) this.jump()
    return platform?.standingX ?? targetX
  }

  private happens(chance: number) { return Math.random() < chancePerFrame(chance, Actor.frameSeconds) }
}

interface IApplicantOptions { scene: Phaser.Scene, name: string, sheetId: string, x: number, y: number, isPlayer: boolean, tint?: number }

const addNameLabel = (scene: Phaser.Scene, name: string) => scene.add
  .text(0, 0, name, { fontFamily: 'Arial, sans-serif', fontStyle: 'bold', color: '#ffffff', fontSize: 22 })
  .setOrigin(0.5)
  .setStroke('#221c26', 8)
  .setResolution(2)
  .setDepth(29)

export class Applicant extends Actor {
  readonly stats: TStats = startingStats()
  readonly isPlayer: boolean
  readonly isContender: boolean
  override readonly figureScale: number
  health: number = APPLICANT.health
  burntUntil = 0
  furiousUntil = 0
  isFurious = false
  burnouts = 0
  private readonly sheetId: string
  private readonly tint?: number
  private readonly nameLabel?: Phaser.GameObjects.Text
  private readonly parts: Record<'wave' | 'legs' | 'body' | 'laptop', Phaser.GameObjects.Image>
  private readonly stepOffset = Math.random() * 10

  constructor({ scene, name, sheetId, x, y, isPlayer, tint }: IApplicantOptions) {
    super({ scene, name, x, y, width: 62, height: 146 })
    this.sheetId = sheetId
    this.isPlayer = isPlayer
    this.tint = tint
    this.isContender = tint !== undefined
    this.figureScale = this.isContender ? CONTENDERS.scale : 1
    if (isPlayer) this.health = this.stats.health = APPLICANT.playerHealth
    else if (this.isContender) this.becomeContender()
    else {
      const [slowest, fastest] = APPLICANT.botSpeed
      this.stats.speed = randomInteger(slowest, fastest)
    }
    const playerDepth = isPlayer ? 20 : 0
    const addPart = (key: string, depth: number) => this.draw(scene.add.image(x, 0, key), key).setDepth(depth + playerDepth)
    this.parts = {
      wave: addPart('wave', 10),
      legs: addPart('legs:stand', 10),
      body: addPart(sheetKey(sheetId, 0, 1), 11),
      laptop: addPart('laptop', 12),
    }
    if (this.isContender) this.nameLabel = addNameLabel(scene, name)
  }

  get isBurnt() { return this.burntUntil > 0 }

  get speed() {
    if (!this.isFurious) return this.stats.speed
    return this.stats.speed * (this.isPlayer ? PLAYER_RAGE.speed : RAGE.speed)
  }

  redraw(time: number) {
    const { wave, legs, body, laptop } = this.parts
    for (const part of [wave, legs, laptop]) part.setVisible(!this.isBurnt)
    for (const part of [wave, legs, body]) {
      if (this.isFurious && !this.isBurnt) part.setTint(FURIOUS_TINT)
      else if (this.tint === undefined) part.clearTint()
      else part.setTint(this.tint)
    }
    this.nameLabel?.setVisible(!this.isBurnt).setPosition(this.x, this.feet + 16)
    if (this.isBurnt) this.draw(body, 'ball').setPosition(this.x, this.feet).setRotation(0)
    else this.redrawMoving(time)
  }

  destroy() {
    super.destroy()
    this.nameLabel?.destroy()
    for (const part of Object.values(this.parts)) part.destroy()
  }

  private becomeContender() {
    const { health, damage, speed, fireEvery } = CONTENDERS
    Object.assign(this.stats, { health, damage, speed, fireEvery })
    this.health = health
  }

  private draw(part: Phaser.GameObjects.Image, key: string) {
    place(part, key)
    return part.setScale(part.scale * this.figureScale)
  }

  private legsPose(stepPhase: number): TLegsPose {
    if (!this.isGrounded) return 'jump'
    if (!this.isRunning) return 'stand'
    return Math.sin(stepPhase) > 0 ? 'runA' : 'runB'
  }

  private redrawMoving(time: number) {
    const { wave, legs, body, laptop } = this.parts
    const stepPhase = time * 11 + this.stepOffset
    const swing = this.isRunning ? Math.sin(stepPhase) : 0
    const bounce = this.isGrounded ? Math.abs(swing) * 5 : 0
    const tilt = clamp(this.hitbox.body.velocity.x / 3200, -0.12, 0.12) + swing * 0.04
    const isBlinking = time < this.untouchableUntil && Math.sin(time * 40) > 0

    this.draw(legs, `legs:${this.legsPose(stepPhase)}`).setPosition(this.x, this.feet)
    this.draw(body, sheetKey(this.sheetId, damageStage(this.healthPercent), this.direction))
    for (const part of [wave, body, laptop]) part.setPosition(this.x, this.feet - bounce).setRotation(tilt)
    for (const part of [wave, legs, laptop]) part.setFlipX(this.direction < 0)
    for (const part of [wave, legs, body, laptop]) part.setAlpha(isBlinking ? 0.45 : 1)
    wave.setRotation(tilt + Math.sin(time * 14 + this.stepOffset) * 0.05)
  }
}

export class Recruiter extends Actor {
  readonly stats: TStats = hrStats()
  health: number = HR_NUMBERS.health
  hasOffer = true
  private readonly image: Phaser.GameObjects.Image

  constructor(scene: Phaser.Scene) {
    super({ scene, name: 'HR', x: 2400, y: 990, width: 74, height: 146 })
    const key = hrKey(0, true, 'stand')
    this.image = place(scene.add.image(0, 0, key), key).setDepth(18)
  }

  get speed() { return this.stats.speed * (this.hasOffer ? 1 : HR_NUMBERS.angrySpeed / HR_NUMBERS.speed) }

  redraw(time: number) {
    const rednessLevel = this.hasOffer ? redness(this.healthPercent) : 4
    const stepSwing = Math.sin(time * 14)
    const bounce = this.isRunning ? Math.abs(stepSwing) * 5 : 0
    const shake = rednessLevel === 4 ? Math.sin(time * 70) * 2 : 0
    place(this.image, hrKey(rednessLevel, this.hasOffer, this.pose(stepSwing)))
      .setPosition(this.x + shake, this.feet - bounce)
      .setRotation(clamp(this.hitbox.body.velocity.x / 3200, -0.1, 0.1))
  }

  private pose(stepSwing: number): THrPose {
    if (!this.isRunning) return 'stand'
    return stepSwing > 0 ? 'runA' : 'runB'
  }
}

export const isBurntOut = (actor: Actor) => actor instanceof Applicant && actor.isBurnt
