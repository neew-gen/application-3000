import type Phaser from 'phaser'
import { isBurntOut, type Actor, type TPhysicsZone } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { ENVY, HOLD_EXPERIENCE_EVERY, OFFER } from '../config.ts'
import { clamp, distance, type IPoint } from '../geometry.ts'
import { randomBetween, randomElement } from '../random.ts'
import { envyLevel } from '../rules.ts'
import { sounds } from '../sound.ts'
import { HR_SCALE, place } from '../textures.ts'

const WIDTH = 56
const HEIGHT = 40
/** Just below the next level: one burnout always takes a whole level away. */
const MOST_ENVY_SECONDS = ENVY.every * ENVY.max - 0.01

export class Offer {
  holder?: Actor
  receiver?: Actor
  readonly secondsHeld = new Map<string, number>()
  private readonly arena: Arena
  private readonly zone: TPhysicsZone
  private readonly image: Phaser.GameObjects.Image
  private lastLoser?: Actor
  private canBeTakenAt = 0

  constructor(arena: Arena) {
    this.arena = arena
    this.zone = arena.physics.add.existing(arena.add.zone(2400, 800, WIDTH, HEIGHT)) as TPhysicsZone
    this.zone.body.setCollideWorldBounds(true).setBounce(0.55)
    arena.physicsZones.push(this.zone)
    this.image = place(arena.add.image(0, 0, 'offer'), 'offer').setDepth(36)
  }

  get x() { return this.zone.x }
  get y() { return this.zone.y }

  isHeldBy(actor: Actor) { return this.holder === actor }

  envyLevelOf(actor: Actor) {
    if (!this.isHeldBy(actor) || actor === this.arena.hr) return 1
    return Math.min(ENVY.max, envyLevel(actor.envySeconds, ENVY.every))
  }

  /** Attack helps to defend: a rival burnt out by the holder takes one level of envy away. */
  calmEnvy(holder: Actor) {
    const { player, speech, texts } = this.arena
    if (!this.isHeldBy(holder)) return
    if (holder === player && this.envyLevelOf(player) > 1) speech.say(player, texts.lessEnvy, 1.2)
    holder.envySeconds = Math.max(0, holder.envySeconds - ENVY.every)
  }

  giveTo(actor: Actor) {
    const { hr, texts, speech, elapsedSeconds } = this.arena
    this.holder = actor
    this.receiver = undefined
    this.arena.log('offer', { to: actor.name })
    this.zone.body.enable = false
    hr.hasOffer = actor === hr
    actor.nextThought = 0
    actor.target = undefined
    actor.health = actor.maxHealth
    actor.untouchableUntil = elapsedSeconds + (actor === hr ? 0 : OFFER.safeAfterPickup)
    if (elapsedSeconds === 0) return
    sounds.offer()
    speech.say(actor, actor === hr ? texts.hrBack : texts.hired, 1.6)
  }

  lieAt({ x, y }: IPoint) {
    this.fall(x, y)
    this.zone.body.setVelocity(0, 0)
  }

  passFromHolder(nextOwner?: Actor) {
    const { holder } = this
    if (!holder) return
    this.holder = undefined
    this.arena.hr.hasOffer = false
    this.lastLoser = holder
    this.arena.log('lost', { from: holder.name, by: nextOwner?.name })
    if (nextOwner && this.canReceive(nextOwner)) this.receiver = nextOwner
    else this.fall(holder.x, holder.y - 100)
  }

  update(frameSeconds: number) {
    this.updateEnvy(frameSeconds)
    if (this.holder) this.stayWithHolder(this.holder, frameSeconds)
    else if (this.receiver) this.flyTo(this.receiver, frameSeconds)
    else this.waitOnGround(frameSeconds)
    this.image.setPosition(this.x, this.y).setRotation(this.rotation())
  }

  private canReceive(actor: Actor) { return actor.hitbox.active && !isBurntOut(actor) }

  private updateEnvy(frameSeconds: number) {
    for (const actor of this.arena.everyone) {
      const change = this.isHeldBy(actor) ? frameSeconds : -frameSeconds
      actor.envySeconds = clamp(actor.envySeconds + change, 0, MOST_ENVY_SECONDS)
    }
  }

  private stayWithHolder(holder: Actor, frameSeconds: number) {
    this.secondsHeld.set(holder.name, (this.secondsHeld.get(holder.name) ?? 0) + frameSeconds)
    if (holder === this.arena.hr) {
      this.zone.setPosition(holder.x + 50 * HR_SCALE, holder.feet - 138 * HR_SCALE)
      return
    }
    this.zone.setPosition(holder.x, holder.feet - 200 * holder.figureScale)
    this.arena.levels.gainExperience(holder, frameSeconds / HOLD_EXPERIENCE_EVERY)
  }

  private flyTo(receiver: Actor, frameSeconds: number) {
    const distanceLeft = distance(this, receiver)
    if (!this.canReceive(receiver)) this.fall(this.x, this.y)
    else if (distanceLeft < 50) this.giveTo(receiver)
    else {
      const flownShare = Math.min(1, OFFER.flight * frameSeconds / distanceLeft)
      this.zone.setPosition(this.x + (receiver.x - this.x) * flownShare, this.y + (receiver.y - this.y) * flownShare)
    }
  }

  private fall(x: number, y: number) {
    const { body } = this.zone
    this.receiver = undefined
    this.canBeTakenAt = this.arena.elapsedSeconds + OFFER.noPickupAfterDrop
    body.enable = true
    body.reset(x, Math.max(y, 40))
    body.setVelocity(randomBetween([-380, 380]), -620)
  }

  private waitOnGround(frameSeconds: number) {
    const { body } = this.zone
    if (body.blocked.down || body.touching.down) body.setVelocityX(body.velocity.x * 0.96 ** (frameSeconds * 60))
    const takers = this.arena.everyone.filter(actor => this.canTake(actor) && this.isTouchedBy(actor))
    if (takers.length) this.giveTo(randomElement(takers))
  }

  private canTake(actor: Actor) {
    const { elapsedSeconds } = this.arena
    const extraWait = actor === this.lastLoser ? 0.7 : 0
    return !isBurntOut(actor) && elapsedSeconds >= actor.stunnedUntil && elapsedSeconds >= this.canBeTakenAt + extraWait
  }

  private isTouchedBy({ x, y, hitbox }: Actor) {
    return Math.abs(x - this.x) < (WIDTH + hitbox.width) / 2 && Math.abs(y - this.y) < (HEIGHT + hitbox.height) / 2
  }

  private rotation() {
    if (this.holder) return 0.1
    const { elapsedSeconds } = this.arena
    return this.receiver ? elapsedSeconds * 14 : Math.sin(elapsedSeconds * 9) * 0.25
  }
}
