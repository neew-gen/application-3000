import type Phaser from 'phaser'
import { Applicant, isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { ANGRY_SHIELD_DAMAGE, APPLICANT, BURN_EXPERIENCE, CHAIN_DISTANCE, CONTENDERS, LEECH_EVERY, MOST_HEALTH, WORLD } from '../config.ts'
import { angleBetween, distance, pointInDirection, type IPoint } from '../geometry.ts'
import { randomBetween, randomElement } from '../random.ts'
import { canCollide } from '../rules.ts'
import { sounds } from '../sound.ts'
import { place } from '../textures.ts'
import { shotLook } from './shotLook.ts'

interface IShot {
  image: Phaser.GameObjects.Image
  from: Actor
  target?: Actor
  isHoming?: boolean
  isFromBurst?: boolean
  piercesLeft: number
  pierced: Actor[]
  velocityX: number
  velocityY: number
  halfWidth: number
  halfHeight: number
  damage: number
  until: number
  turnAt?: (seconds: number) => number
}
/** at: where the word starts, the hand of its author when it is not set. */
interface IThrow { from: Actor, to: IPoint, speed: number, target?: Actor, at?: IPoint, isHoming?: boolean, isFromBurst?: boolean }
interface IBurst { at: IPoint, by: Actor }
interface IHit { from: Actor, velocityX: number, damage: number, isFromBurst?: boolean }

const HAND_HEIGHT = 20
const ANGLE_BETWEEN_WORDS = 0.16

export class Shots {
  list: IShot[] = []
  private bursts: IBurst[] = []
  private nextLeechAt = 0
  private readonly arena: Arena

  constructor(arena: Arena) {
    this.arena = arena
  }

  throwVolley({ from, to, speed, target }: IThrow, words: string[]) {
    const { extraShots } = from.stats
    const hand = { x: from.x, y: from.y - HAND_HEIGHT }
    const middleAngle = angleBetween(hand, to)
    for (let i = 0; i <= extraShots; i++) {
      const angle = middleAngle + (i - extraShots / 2) * ANGLE_BETWEEN_WORDS
      this.throwWord({ from, to: pointInDirection(hand, angle, 500), speed, target }, randomElement(words))
    }
  }

  throwWord({ from, to, speed, target, at, isHoming, isFromBurst }: IThrow, text: string) {
    const { player, hr, elapsedSeconds } = this.arena
    if (from !== hr) this.arena.applicationsThrown++
    const { wordSize, damage, pierces } = from.stats
    const isPlayerShot = from === player
    if (!at) from.lastThrow = elapsedSeconds
    const start = at ?? { x: from.x, y: from.y - HAND_HEIGHT }
    const angle = angleBetween(start, to)
    const velocityX = Math.cos(angle) * speed
    const { key, half, scale: ownScale, turnAt } = shotLook(this.arena, { from, text, velocityX })
    const image = place(this.arena.add.image(start.x + Math.sign(velocityX) * 40, start.y, key), key)
    const scale = image.scale * ownScale * wordSize
    image.setDepth(isPlayerShot ? 34 : 30).setScale(scale * 0.3)
    // Pale words belong to somebody else's duel and cannot hurt the player.
    if (target && target !== player && !isPlayerShot) image.setAlpha(0.45)
    this.arena.tweens.add({ targets: image, scale, duration: 160, ease: 'Back.Out' })
    this.list.push({
      image,
      from,
      target,
      isHoming,
      isFromBurst,
      piercesLeft: pierces,
      pierced: [],
      velocityX,
      velocityY: Math.sin(angle) * speed,
      halfWidth: half.x * ownScale * wordSize,
      halfHeight: half.y * wordSize,
      damage,
      until: elapsedSeconds + (isPlayerShot ? 1.5 : 2.1),
      turnAt,
    })
  }

  update(frameSeconds: number) {
    const { everyone } = this.arena
    this.list = this.list.filter(shot => this.moveShot(shot, everyone, frameSeconds))
    this.collideWords()
    // Only now: the list above is new, words added to it earlier would be lost.
    for (const burst of this.bursts.splice(0)) this.burst(burst)
  }

  hit(hit: IHit, victim: Actor) {
    const { from, velocityX, damage } = hit
    const { player, hr, offer, elapsedSeconds } = this.arena
    const side = Math.sign(velocityX) || 1
    if (from === player || victim === player) sounds.hit()
    if (victim === hr && !offer.isHeldBy(hr)) {
      hr.knock(side, elapsedSeconds, 160)
      return
    }
    const damageWithEnvy = damage + offer.envyLevelOf(victim) - 1
    victim.health -= damageWithEnvy
    if (from.stats.healsByHits) this.leech(from)
    if (victim === player) this.arena.log('hit', { by: from.name, damage: damageWithEnvy, health: victim.health })
    if (victim instanceof Applicant) this.hurtApplicant(victim, hit)
    else if (victim.health <= 0) this.arena.hrBehaviour.losePatience(from)
  }

  /** Whoever is burnt out by words of a burst does not burst: otherwise one shot would clear the whole map. */
  burnOut(victim: Applicant, by: Actor, canBurst = true) {
    const { player, offer, speech, texts, elapsedSeconds } = this.arena
    if (victim.isPlayer || by === player) this.arena.log('burn', { who: victim.name, by: by.name })
    const isHunting = !offer.isHeldBy(by)
    if (offer.isHeldBy(victim)) offer.passFromHolder(by)
    victim.health = 0
    victim.burnouts++
    victim.target = undefined
    victim.burntUntil = elapsedSeconds + APPLICANT.respawn
    victim.hitbox.body.setVelocity(randomBetween([-160, 160]), -320).setDragX(200)
    if (victim.isPlayer || Math.random() < 0.5) speech.say(victim, texts.burnt, 1.4)
    if (victim.isPlayer) {
      sounds.crumple()
      this.arena.cameras.main.shake(200, 0.006)
    }
    if (canBurst && by.stats.burstWords) this.bursts.push({ at: { x: victim.x, y: victim.y }, by })
    this.rewardWinner(by)
    this.teachWinner(by, victim, isHunting)
    offer.calmEnvy(by)
  }

  private moveShot(shot: IShot, people: Actor[], frameSeconds: number) {
    const { elapsedSeconds } = this.arena
    const { image } = shot
    if (shot.isHoming && shot.target) this.turnTo(shot, shot.target)
    image.x += shot.velocityX * frameSeconds
    image.y += shot.velocityY * frameSeconds
    if (shot.turnAt) image.setAngle(shot.turnAt(elapsedSeconds))
    const victim = people.find(actor => this.canHurt(shot, actor) && this.isTouching(shot, actor))
    const decoy = this.touchedDecoy(shot)
    const shielded = [victim, decoy].find(actor => actor && elapsedSeconds < actor.shieldUntil)
    if (shielded) {
      this.sendBack(shot, shielded)
      return true
    }
    if (victim) this.hit(shot, victim)
    const isStopped = (victim && !this.pierce(shot, victim)) || !!decoy
    const isStillFlying = !isStopped && elapsedSeconds <= shot.until && image.y <= WORLD.ground - 10
    if (!isStillFlying) this.arena.tweens.add({ targets: image, scale: 0, angle: 30, duration: 120, onComplete: () => image.destroy() })
    return isStillFlying
  }

  private pierce(shot: IShot, victim: Actor) {
    if (!shot.piercesLeft) return false
    shot.piercesLeft--
    shot.pierced.push(victim)
    shot.isHoming = false
    shot.target = undefined
    return true
  }

  /** Words fly out of a burnt rival: around, or straight at others with the golden card "chain". */
  private burst({ at, by }: IBurst) {
    const { burstWords, chainsBursts } = by.stats
    const others = chainsBursts ? this.rivalsAround(at, by) : []
    for (let i = 0; i < burstWords; i++) {
      const target = others.length ? others[i % others.length] : undefined
      const to = target ?? pointInDirection(at, Math.PI * 2 * i / burstWords - Math.PI / 2, 500)
      const word = { from: by, at, to, target, isHoming: !!target, isFromBurst: true, speed: APPLICANT.shotSpeed }
      this.throwWord(word, randomElement(this.arena.texts.pitches))
    }
  }

  private rivalsAround(at: IPoint, by: Actor) {
    const { everyone, hr, offer } = this.arena
    return everyone.filter(actor => actor !== by && !isBurntOut(actor) && distance(actor, at) < CHAIN_DISTANCE)
      .filter(actor => actor !== hr || offer.isHeldBy(hr))
  }

  /** The golden card "leech". */
  private leech(actor: Actor) {
    const { elapsedSeconds } = this.arena
    if (elapsedSeconds < this.nextLeechAt || isBurntOut(actor)) return
    this.nextLeechAt = elapsedSeconds + LEECH_EVERY
    actor.health = Math.min(actor.maxHealth, actor.health + 1)
  }

  private touchedDecoy(shot: IShot) {
    const { decoy: { actor }, player } = this.arena
    return actor && shot.from !== player && this.isTouching(shot, actor) ? actor : undefined
  }

  private turnTo(shot: IShot, target: IPoint) {
    const speed = Math.hypot(shot.velocityX, shot.velocityY)
    const angle = angleBetween(shot.image, target)
    shot.velocityX = Math.cos(angle) * speed
    shot.velocityY = Math.sin(angle) * speed
  }

  private canHurt({ from, target, pierced }: IShot, actor: Actor) {
    if (actor === from || (target && actor !== target) || pierced.includes(actor)) return false
    return this.arena.elapsedSeconds >= actor.untouchableUntil && !isBurntOut(actor)
  }

  private isTouching({ image, halfWidth, halfHeight }: IShot, { x, y, hitbox }: Actor) {
    return Math.abs(x - image.x) < hitbox.width / 2 + halfWidth * 0.7 && Math.abs(y - image.y) < hitbox.height / 2 + halfHeight
  }

  private sendBack(shot: IShot, shielded: Actor) {
    // The decoy fights for the player.
    const newOwner = shielded === this.arena.decoy.actor ? this.arena.player : shielded
    const speed = Math.hypot(shot.velocityX, shot.velocityY) * 1.4
    const angle = angleBetween(shielded, shot.from)
    shot.velocityX = Math.cos(angle) * speed
    shot.velocityY = Math.sin(angle) * speed
    const { angryShield } = newOwner.stats
    shot.target = angryShield ? shot.from : undefined
    shot.isHoming = angryShield
    if (angryShield) shot.damage *= ANGRY_SHIELD_DAMAGE
    shot.from = newOwner
    shot.piercesLeft = newOwner.stats.pierces
    shot.pierced = []
    shot.until = this.arena.elapsedSeconds + 1.5
    shot.image.setAlpha(1)
  }

  private collideWords() {
    const collided = new Set<IShot>()
    this.list.forEach((shot, i) => {
      if (collided.has(shot)) return
      const opposite = this.list.slice(i + 1).find(other =>
        !collided.has(other) && canCollide(shot, other) && this.areOverlapping(shot, other))
      if (!opposite) return
      collided.add(shot).add(opposite)
      this.flashBetween(shot, opposite)
    })
    if (!collided.size) return
    for (const { image } of collided) image.destroy()
    this.list = this.list.filter(shot => !collided.has(shot))
  }

  private areOverlapping(a: IShot, b: IShot) {
    const isCloseX = Math.abs(a.image.x - b.image.x) <= (a.halfWidth + b.halfWidth) * 0.8
    const isCloseY = Math.abs(a.image.y - b.image.y) <= 14 + a.halfHeight + b.halfHeight
    return isCloseX && isCloseY
  }

  private flashBetween(a: IShot, b: IShot) {
    const { player, add, tweens } = this.arena
    const x = (a.image.x + b.image.x) / 2
    const y = (a.image.y + b.image.y) / 2
    const flash = add.star(x, y, 8, 14, 34, 0xffd21f).setStrokeStyle(4, 0x221c26).setDepth(35)
    tweens.add({ targets: flash, scale: 1.7, alpha: 0, angle: 60, duration: 220, onComplete: () => flash.destroy() })
    if (a.from === player || b.from === player) sounds.clash()
  }

  private hurtApplicant(victim: Applicant, { from, velocityX, isFromBurst }: IHit) {
    const { hr, elapsedSeconds } = this.arena
    victim.knock(Math.sign(velocityX) || 1, elapsedSeconds, from === hr ? 320 : 150)
    // A short pause after a hit, so that a burst cannot take everything at once.
    if (victim.isPlayer) victim.untouchableUntil = elapsedSeconds + 0.35
    if (victim.health <= 0) this.burnOut(victim, from, !isFromBurst)
  }

  /** Burning rivals out teaches more while somebody else has the offer. */
  private teachWinner(winner: Actor, victim: Applicant, isHunting: boolean) {
    const { player, hr, levels, speech, texts } = this.arena
    if (winner === hr) {
      levels.gainExperience(hr)
      return
    }
    levels.gainExperience(winner, victim.isContender ? CONTENDERS.experience : BURN_EXPERIENCE[isHunting ? 'hunter' : 'holder'])
    if (winner === player && isHunting) speech.say(player, texts.moreExperience, 1)
  }

  private rewardWinner(winner: Actor) {
    if (winner instanceof Applicant && !winner.isBurnt) {
      if (winner.stats.growsByBurns && winner.maxHealth < MOST_HEALTH) winner.stats.health++
      winner.health = Math.min(winner.maxHealth, winner.health + winner.stats.healPerBurn)
    }
    if (winner !== this.arena.player) return
    this.arena.rivalsBurnt++
    sounds.win()
  }
}
