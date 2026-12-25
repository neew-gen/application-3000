import { isBurntOut, type Actor, type Applicant } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { APPLICANT, DIRECT, RELOCATION, SIGHT_DISTANCE, SPAM, SPAMBOT_EVERY, WORLD } from '../config.ts'
import { angleBetween, clamp, distance, pointInDirection, spotsAbovePlatforms, type IPoint } from '../geometry.ts'
import { randomBetween, randomElement } from '../random.ts'
import { sounds } from '../sound.ts'

export type TSkillKey = 'Q' | 'E'
export type TSkillName = 'spam' | 'direct' | 'sick' | 'move'

interface ISpamBurst { from: Applicant, wordsLeft: number, nextWordAt: number, getAim: () => IPoint }
interface IDirectJump { from: Applicant, to?: Actor, at: number }

const OFFER_WAIT_SECONDS = 1.5

export class Skills {
  private readonly arena: Arena
  private readonly readyAt: Record<TSkillName, number> = { spam: 0, direct: 0, sick: 0, move: 0 }
  private spamBursts: ISpamBurst[] = []
  private directJumps: IDirectJump[] = []
  private nextOwnWordAt = 0

  constructor(arena: Arena) {
    this.arena = arena
  }

  nameOf(key: TSkillKey): TSkillName {
    const { offer, player } = this.arena
    if (offer.isHeldBy(player)) return key === 'Q' ? 'sick' : 'move'
    return key === 'Q' ? 'spam' : 'direct'
  }

  readyShare(name: TSkillName) {
    return 1 - clamp((this.readyAt[name] - this.arena.elapsedSeconds) / this.cooldownOf(name), 0, 1)
  }

  use(key: TSkillKey) {
    const { player, offer, playerControl, isRunning, elapsedSeconds } = this.arena
    const name = this.nameOf(key)
    if (!isRunning || player.isBurnt || elapsedSeconds < this.readyAt[name]) return
    if (name === 'direct' && !offer.holder && !offer.receiver) return
    this.readyAt[name] = elapsedSeconds + this.cooldownOf(name)
    this.arena.log('skill', name)
    switch (name) {
      case 'spam': return this.startSpam(player, () => playerControl.aim(), 0)
      case 'direct': return this.startDirectJump({ from: player, at: elapsedSeconds + DIRECT.warning })
      case 'sick': return this.takeSickLeave()
      case 'move': return this.escape()
    }
  }

  startSpam(from: Applicant, getAim: () => IPoint, warningSeconds: number) {
    const { speech, texts, elapsedSeconds } = this.arena
    speech.say(from, texts.spamWarning, Math.max(warningSeconds, 0.6))
    this.spamBursts.push({ from, getAim, wordsLeft: from.stats.spamShots, nextWordAt: elapsedSeconds + warningSeconds })
  }

  startDirectJump(jump: IDirectJump) {
    const { speech, texts, elapsedSeconds } = this.arena
    speech.say(jump.from, texts.directWarning, jump.at - elapsedSeconds)
    this.scheduleSilentJump(jump)
  }

  scheduleSilentJump(jump: IDirectJump) { this.directJumps.push(jump) }

  relocate(actor: Actor, words: string) {
    const { everyone, player, speech } = this.arena
    const others = everyone.filter(other => other !== actor && !isBurntOut(other))
    const freeSpaceAt = (spot: IPoint) => Math.min(...others.map(other => distance(spot, other)))
    const [freestSpot] = spotsAbovePlatforms(80).sort((a, b) => freeSpaceAt(b) - freeSpaceAt(a))
    this.teleport(actor, freestSpot)
    speech.say(actor, words, 1.4)
    if (actor === player || distance(actor, player) < SIGHT_DISTANCE) sounds.teleport()
  }

  update() {
    this.spamBursts = this.spamBursts.filter(burst => this.continueSpam(burst))
    this.directJumps = this.directJumps.filter(jump => this.isStillWaiting(jump))
    this.arena.decoy.update()
    this.writeByItself()
  }

  private cooldownOf(name: TSkillName) {
    const { directCooldown, sickCooldown, moveCooldown } = this.arena.player.stats
    return { spam: SPAM.cooldown, direct: directCooldown, sick: sickCooldown, move: moveCooldown }[name]
  }

  private escape() {
    const { player, bots, decoy, texts } = this.arena
    const { x, y } = player
    this.directJumps = this.directJumps.filter(({ to }) => to !== player)
    bots.calmDown(RELOCATION.calm)
    this.relocate(player, texts.relocation)
    if (player.stats.leavesDecoy) decoy.leaveAt({ x, y })
  }

  private takeSickLeave() {
    const { player, speech, texts, elapsedSeconds } = this.arena
    player.shieldUntil = elapsedSeconds + player.stats.sickSeconds
    speech.say(player, texts.sickLeave, 1.4)
    sounds.win()
  }

  /** The golden card "spambot". */
  private writeByItself() {
    const { player, playerControl, elapsedSeconds } = this.arena
    if (!player.stats.endlessSpam || player.isBurnt || elapsedSeconds < this.nextOwnWordAt || !playerControl.seesRival) return
    this.nextOwnWordAt = elapsedSeconds + SPAMBOT_EVERY
    this.throwSpamWord({ from: player, getAim: () => playerControl.aim() })
  }

  private continueSpam(burst: ISpamBurst) {
    const { from } = burst
    if (from.isBurnt || !from.hitbox.active) return false
    if (this.arena.elapsedSeconds < burst.nextWordAt) return true
    this.throwSpamWord(burst)
    burst.nextWordAt = this.arena.elapsedSeconds + SPAM.every
    burst.wordsLeft--
    return burst.wordsLeft > 0
  }

  private throwSpamWord({ from, getAim }: Pick<ISpamBurst, 'from' | 'getAim'>) {
    const { shots, player, texts } = this.arena
    const angle = angleBetween(from, getAim()) + randomBetween([-SPAM.spread, SPAM.spread])
    shots.throwWord({
      from,
      to: pointInDirection(from, angle, 500),
      speed: from.isPlayer ? APPLICANT.shotSpeed * 1.15 : APPLICANT.botShotSpeed * 1.2,
      target: from.isPlayer ? undefined : from.target ?? player,
    }, randomElement(texts.spam))
    if (from.isPlayer) sounds.shot()
  }

  private isStillWaiting({ from, to: chosenTarget, at }: IDirectJump) {
    const { offer, elapsedSeconds } = this.arena
    const target = chosenTarget ?? offer.holder ?? offer.receiver
    if (!target) {
      // The offer fell to the ground meanwhile: wait for the next owner, the skill is not wasted.
      if (elapsedSeconds < at + OFFER_WAIT_SECONDS && !from.isBurnt) return true
      this.readyAt.direct = elapsedSeconds
      return false
    }
    if (from === target || !this.isInFight(from) || !this.isInFight(target)) return false
    if (elapsedSeconds < at) return true
    this.jumpBehind(from, target)
    return false
  }

  private isInFight(actor: Actor) { return actor.hitbox.active && !isBurntOut(actor) }

  private jumpBehind(from: Applicant, target: Actor) {
    const { shots, player, hr, hrBehaviour, texts, elapsedSeconds } = this.arena
    if (target === hr) hrBehaviour.beCaughtOffGuard()
    const x = clamp(target.x - target.direction * DIRECT.behind, 50, WORLD.width - 50)
    this.teleport(from, { x, y: target.y })
    from.direction = target.x < x ? -1 : 1
    from.jumpsLeft = 1
    from.untouchableUntil = elapsedSeconds + 0.3
    shots.throwWord({
      from,
      to: target,
      speed: from.isPlayer ? APPLICANT.shotSpeed : APPLICANT.botShotSpeed,
      target: from.isPlayer ? undefined : target,
    }, texts.direct)
    if (from.isPlayer || target === player) sounds.teleport()
    if (from.stats.stealingJump) this.snatchOffer(from, target)
  }

  /** The golden card "pull". */
  private snatchOffer(by: Applicant, target: Actor) {
    const { offer, hr, hrBehaviour } = this.arena
    if (!offer.isHeldBy(target)) return
    if (target === hr) hrBehaviour.losePatience(by)
    else offer.passFromHolder(by)
  }

  private teleport(actor: Actor, { x, y }: IPoint) {
    this.showSmoke(actor)
    actor.hitbox.body.reset(x, y)
    this.showSmoke({ x, y })
  }

  private showSmoke({ x, y }: IPoint) {
    const { add, tweens } = this.arena
    for (let i = 0; i < 6; i++) {
      const cloud = add.circle(x, y, 16, 0xffffff).setStrokeStyle(4, 0x221c26).setDepth(33)
      tweens.add({
        targets: cloud,
        x: x + randomBetween([-80, 80]),
        y: y + randomBetween([-90, 60]),
        scale: 0,
        duration: 380,
        onComplete: () => cloud.destroy(),
      })
    }
  }
}
