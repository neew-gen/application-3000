import type Phaser from 'phaser'
import type { TDirection } from './art.ts'
import { CrowdFigure } from './characters/CrowdFigure.ts'
import { HrFigure } from './characters/HrFigure.ts'
import { CONTENDER_IDS, type TContender } from './characters/contenders/contender.ts'
import { ThrowerFigure } from './characters/contenders/ThrowerFigure.ts'
import { VibeCoderFigure } from './characters/contenders/VibeCoderFigure.ts'
import type { IFigure, IMovement } from './characters/figure.ts'
import { APPLICANT, CONTENDERS, HR as HR_NUMBERS, PLATFORMS, PLAYER_RAGE, RAGE } from './config.ts'
import { distance, type IPoint } from './geometry.ts'
import { randomBetween, randomInteger } from './random.ts'
import { chancePerFrame, damageStage, nextPlatform, redness, type IPlatform } from './rules.ts'
import { hrStats, startingStats, type IUpgrade, type TStats } from './upgrades.ts'

export type TPhysicsZone = Phaser.GameObjects.Zone & { body: Phaser.Physics.Arcade.Body }

const RUNNING_SPEED = 20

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
  lastThrow = -Infinity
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
  readonly voiceSpeed = randomBetween([0.92, 1.12])

  private nextStep?: IPlatform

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
  abstract hide(): void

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

  jump(isFromGround = this.isGrounded) {
    const { body } = this.hitbox
    if (isFromGround) this.jumpsLeft = this.stats.airJumps
    else if (this.jumpsLeft > 0) this.jumpsLeft--
    else return false
    // A second press on the way up adds to the first: two quick presses fly as high as two slow ones.
    const rising = Math.max(0, -body.velocity.y)
    body.setVelocityY(-(isFromGround ? APPLICANT.jump : Math.hypot(APPLICANT.secondJump, rising)))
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

  protected movementAt(time: number): IMovement {
    const { x, feet, direction, isGrounded, isRunning } = this
    const { x: velocityX } = this.hitbox.body.velocity
    const sinceThrow = time - this.lastThrow
    const untilThrow = this.nextShot - time
    return { time, x, feet, direction, isGrounded, isRunning, velocityX, sinceThrow, untilThrow }
  }

  private chooseEscape(hunters: Actor[]): IPoint {
    const spots = PLATFORMS
      .map(({ x, y, width }) => ({ x: x + width * randomBetween([0.25, 0.75]), y: y - 73 }))
      .filter(spot => distance(spot, this) > 250 && distance(spot, this) < 1300)
      .map(spot => ({ ...spot, freeSpace: Math.min(900, ...hunters.map(hunter => distance(spot, hunter))) + Math.random() * 300 }))
    return spots.sort((a, b) => b.freeSpace - a.freeSpace)[0]
  }

  private climbTowards(targetX: number) {
    const platform = nextPlatform({ platforms: PLATFORMS, x: this.x, feet: this.feet, targetX, chosen: this.nextStep })
    this.nextStep = platform
    if (platform) {
      const isUnderPlatform = this.x > platform.x + 20 && this.x < platform.x + platform.width - 20
      if (isUnderPlatform && this.isGrounded && this.happens(0.15)) this.jump()
    }
    if (!this.isGrounded && this.jumpsLeft > 0 && this.hitbox.body.velocity.y > -80) this.jump()
    return platform?.standingX ?? targetX
  }

  private happens(chance: number) { return Math.random() < chancePerFrame(chance, Actor.frameSeconds) }
}

interface ILook { lookId?: string, contender?: TContender }
interface IApplicantOptions extends ILook { scene: Phaser.Scene, name: string, x: number, y: number, isPlayer: boolean }

const makeFigure = (scene: Phaser.Scene, depth: number, { lookId = '0', contender }: ILook): IFigure => {
  if (!contender) return new CrowdFigure({ scene, lookId, depth })
  return contender === 'vibeCoder' ? new VibeCoderFigure(scene, depth) : new ThrowerFigure({ scene, depth, id: contender })
}

const addNameLabel = (scene: Phaser.Scene, name: string) => scene.add
  .text(0, 0, name, { fontFamily: 'Arial, sans-serif', fontStyle: 'bold', color: '#ffffff', fontSize: 22 })
  .setOrigin(0.5)
  .setStroke('#221c26', 8)
  .setResolution(2)
  .setDepth(29)

export class Applicant extends Actor {
  readonly stats: TStats = startingStats()
  readonly isPlayer: boolean
  readonly contender?: TContender
  override readonly figureScale: number
  health: number = APPLICANT.health
  burntUntil = 0
  furiousUntil = 0
  isFurious = false
  burnouts = 0
  private readonly nameLabel?: Phaser.GameObjects.Text
  private readonly figure: IFigure

  constructor({ scene, name, lookId, x, y, isPlayer, contender }: IApplicantOptions) {
    super({ scene, name, x, y, width: 62, height: 146 })
    this.isPlayer = isPlayer
    this.contender = contender
    this.figureScale = this.isContender ? CONTENDERS.scale : 1
    if (isPlayer) this.health = this.stats.health = APPLICANT.playerHealth
    else if (contender) this.becomeContender(contender)
    else {
      const [slowest, fastest] = APPLICANT.botSpeed
      this.stats.speed = randomInteger(slowest, fastest)
    }
    this.figure = makeFigure(scene, isPlayer ? 31 : 11, { lookId, contender })
    if (this.isContender) this.nameLabel = addNameLabel(scene, name)
  }

  get isContender() { return this.contender !== undefined }

  get isBurnt() { return this.burntUntil > 0 }

  get speed() {
    if (!this.isFurious) return this.stats.speed
    return this.stats.speed * (this.isPlayer ? PLAYER_RAGE.speed : RAGE.speed)
  }

  redraw(time: number) {
    const { isFurious, isBurnt } = this
    this.nameLabel?.setVisible(!isBurnt).setPosition(this.x, this.feet + 16)
    this.figure.redraw({
      ...this.movementAt(time),
      damageStage: damageStage(this.healthPercent),
      isFurious,
      isBlinking: !isBurnt && time < this.untouchableUntil && Math.sin(time * 40) > 0,
      burntFor: isBurnt ? time - this.burntUntil + APPLICANT.respawn : undefined,
    })
  }

  hide() {
    this.nameLabel?.setVisible(false)
    this.figure.hide()
  }

  destroy() {
    super.destroy()
    this.nameLabel?.destroy()
    for (const part of Object.values(this.figure.parts)) part.destroy()
  }

  private becomeContender(contender: TContender) {
    const { health, damage, speed, fireEvery } = CONTENDERS
    Object.assign(this.stats, { health, damage, speed, fireEvery: fireEvery[CONTENDER_IDS.indexOf(contender)] })
    this.health = health
  }
}

export class Recruiter extends Actor {
  readonly stats: TStats = hrStats()
  health: number = HR_NUMBERS.health
  hasOffer = true
  private readonly figure: HrFigure

  constructor(scene: Phaser.Scene) {
    super({ scene, name: 'HR', x: 2400, y: 990, width: 74, height: 146 })
    this.figure = new HrFigure(scene, 18)
  }

  get speed() { return this.stats.speed * (this.hasOffer ? 1 : HR_NUMBERS.angrySpeed / HR_NUMBERS.speed) }

  redraw(time: number) { this.figure.redraw(this.movementAt(time), this.hasOffer ? redness(this.healthPercent) : 4) }

  hide() { this.figure.hide() }
}

export const isBurntOut = (actor: Actor) => actor instanceof Applicant && actor.isBurnt
