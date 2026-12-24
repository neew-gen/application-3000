import type Phaser from 'phaser'
import { Applicant, isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { bubbleWidth } from '../art.ts'
import { APPLICANT, WORLD } from '../config.ts'
import { angleBetween, pointInDirection, type IPoint } from '../geometry.ts'
import { randomBetween, randomElement } from '../random.ts'
import { canCollide } from '../rules.ts'
import { sounds } from '../sound.ts'
import { bubbleKey, place } from '../textures.ts'

interface IShot {
  image: Phaser.GameObjects.Image
  from: Actor
  target?: Actor
  velocityX: number
  velocityY: number
  halfWidth: number
  halfHeight: number
  damage: number
  until: number
}
interface IThrow { from: Actor, to: IPoint, speed: number, target?: Actor }
interface IHit { from: Actor, velocityX: number, damage: number }

const HAND_HEIGHT = 20
const ANGLE_BETWEEN_WORDS = 0.16

export class Shots {
  list: IShot[] = []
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

  throwWord({ from, to, speed, target }: IThrow, text: string) {
    const { player, elapsedSeconds } = this.arena
    const { wordSize, damage } = from.stats
    const isPlayerShot = from === player
    const angle = angleBetween({ x: from.x, y: from.y - HAND_HEIGHT }, to)
    const velocityX = Math.cos(angle) * speed
    const key = bubbleKey(text, velocityX < 0 ? 1 : -1)
    const image = place(this.arena.add.image(from.x + Math.sign(velocityX) * 40, from.y - HAND_HEIGHT, key), key)
    const scale = image.scale * this.wordScale(from) * wordSize
    image.setDepth(isPlayerShot ? 34 : 30).setScale(scale * 0.3)
    // Pale words belong to somebody else's duel and cannot hurt the player.
    if (target && target !== player) image.setAlpha(0.45)
    this.arena.tweens.add({ targets: image, scale, duration: 160, ease: 'Back.Out' })
    this.list.push({
      image,
      from,
      target,
      velocityX,
      velocityY: Math.sin(angle) * speed,
      halfWidth: bubbleWidth(text) * scale,
      halfHeight: 8 * wordSize,
      damage,
      until: elapsedSeconds + (isPlayerShot ? 1.5 : 2.1),
    })
  }

  update(frameSeconds: number) {
    const { everyone } = this.arena
    this.list = this.list.filter(shot => this.moveShot(shot, everyone, frameSeconds))
    this.collideWords()
  }

  hit({ from, velocityX, damage }: IHit, victim: Actor) {
    const { player, hr, offer, elapsedSeconds } = this.arena
    const side = Math.sign(velocityX) || 1
    if (from === player || victim === player) sounds.hit()
    if (victim === hr && !offer.isHeldBy(hr)) {
      hr.knock(side, elapsedSeconds, 160)
      return
    }
    const damageWithEnvy = damage + offer.envyLevelOf(victim) - 1
    victim.health -= damageWithEnvy
    if (victim === player) this.arena.log('hit', { by: from.name, damage: damageWithEnvy, health: victim.health })
    if (victim instanceof Applicant) this.hurtApplicant(victim, from, side)
    else if (victim.health <= 0) this.arena.hrBehaviour.losePatience(from)
  }

  burnOut(victim: Applicant, by: Actor) {
    const { player, offer, speech, texts, levels, elapsedSeconds } = this.arena
    if (victim.isPlayer || by === player) this.arena.log('burn', { who: victim.name, by: by.name })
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
    this.rewardWinner(by)
    levels.gainExperience(by)
  }

  private wordScale(from: Actor) {
    if (from === this.arena.hr) return 0.85
    return from === this.arena.player ? 0.75 : 0.65
  }

  private moveShot(shot: IShot, people: Actor[], frameSeconds: number) {
    const { elapsedSeconds } = this.arena
    const { image } = shot
    image.x += shot.velocityX * frameSeconds
    image.y += shot.velocityY * frameSeconds
    const victim = people.find(actor => this.canHurt(shot, actor) && this.isTouching(shot, actor))
    if (victim && elapsedSeconds < victim.shieldUntil) {
      this.sendBack(shot, victim)
      return true
    }
    if (victim) this.hit(shot, victim)
    const isStillFlying = !victim && elapsedSeconds <= shot.until && image.y <= WORLD.ground - 10
    if (!isStillFlying) this.arena.tweens.add({ targets: image, scale: 0, angle: 30, duration: 120, onComplete: () => image.destroy() })
    return isStillFlying
  }

  private canHurt({ from, target }: IShot, actor: Actor) {
    if (actor === from || (target && actor !== target)) return false
    return this.arena.elapsedSeconds >= actor.untouchableUntil && !isBurntOut(actor)
  }

  private isTouching({ image, halfWidth, halfHeight }: IShot, { x, y, hitbox }: Actor) {
    return Math.abs(x - image.x) < hitbox.width / 2 + halfWidth * 0.7 && Math.abs(y - image.y) < hitbox.height / 2 + halfHeight
  }

  private sendBack(shot: IShot, newOwner: Actor) {
    const speed = Math.hypot(shot.velocityX, shot.velocityY) * 1.4
    const angle = angleBetween(newOwner, shot.from)
    shot.velocityX = Math.cos(angle) * speed
    shot.velocityY = Math.sin(angle) * speed
    shot.from = newOwner
    shot.target = undefined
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

  private hurtApplicant(victim: Applicant, from: Actor, side: number) {
    const { hr, elapsedSeconds } = this.arena
    victim.knock(side, elapsedSeconds, from === hr ? 320 : 150)
    // A short pause after a hit, so that a burst cannot take everything at once.
    if (victim.isPlayer) victim.untouchableUntil = elapsedSeconds + 0.35
    if (victim.health <= 0) this.burnOut(victim, from)
  }

  private rewardWinner(winner: Actor) {
    if (winner instanceof Applicant && !winner.isBurnt) {
      winner.health = Math.min(winner.maxHealth, winner.health + APPLICANT.healPerRivalBurnt)
    }
    if (winner !== this.arena.player) return
    this.arena.rivalsBurnt++
    sounds.win()
  }
}
