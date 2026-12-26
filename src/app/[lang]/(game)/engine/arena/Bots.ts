import { fill } from '@/i18n/fill'
import { Applicant, isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { CONTENDER_IDS, type TContender } from '../characters/contenders/contender.ts'
import { APPLICANT, BOT_SKILL_EVERY, CONTENDERS, CONTENDER_LEVEL_EVERY, DIRECT, FEUD_DISTANCE, HARDEST, MAX_ATTACKERS, NEWCOMER_LEVEL_EVERY, PLATFORMS, PLAYER_PRIORITY_DISTANCE, RAGE, SIGHT_DISTANCE, SPAM, WORLD } from '../config.ts'
import { byDistanceTo, clamp, distance, mix, spotsAbovePlatforms } from '../geometry.ts'
import { randomBetween, randomElement, randomInteger } from '../random.ts'
import { crowdSize } from '../rules.ts'
import { sounds } from '../sound.ts'

const FIRST_BOTS_SECONDS = 8
const NICKNAMED_SHARE = 0.5
const IDLE_SPOTS = 5
const CONTENDER_SHOUTS_EVERY = [6, 11]

export class Bots {
  readonly list: Applicant[] = []
  private readonly arena: Arena
  private readonly nicknames: string[]
  private nextNumber = 2
  private nextRageAt = 0
  private calmUntil = 0
  private readonly contenderReadyAt = [...CONTENDERS.firstAt]
  private readonly nextShoutAt = new Map<TContender, number>()

  constructor(arena: Arena) {
    this.arena = arena
    this.nicknames = arena.botNicknames.toSorted(() => Math.random() - 0.5)
  }

  update() {
    this.removeBurnt()
    this.addNewcomer()
    this.enrageClosest()
    for (const bot of this.list) if (!bot.isBurnt) this.steer(bot)
  }

  calmDown(seconds: number) {
    this.calmUntil = this.arena.elapsedSeconds + seconds
    this.nextRageAt = Math.max(this.nextRageAt, this.calmUntil)
    for (const bot of this.list) bot.furiousUntil = 0
  }

  addNewcomer() {
    this.addContenders()
    const { texts, speech, elapsedSeconds } = this.arena
    if (this.list.length >= crowdSize(elapsedSeconds) - 1) return
    const bot = this.addBot({
      name: this.newcomerNickname() ?? `${texts.applicant}${this.nextNumber}`,
      lookId: String(this.nextNumber),
    })
    this.nextNumber += randomInteger(5, 60)
    if (Math.random() < 0.35) speech.say(bot, randomElement(texts.pitches), 1.2)
  }

  private addContenders() {
    const { texts, elapsedSeconds, difficulty } = this.arena
    const backAfter = mix(CONTENDERS.backAfter, HARDEST.contenderBackAfter, difficulty)
    texts.contenders.forEach((name, i) => {
      if (this.list.some(bot => bot.name === name)) this.contenderReadyAt[i] = elapsedSeconds + backAfter
      else if (elapsedSeconds >= this.contenderReadyAt[i]) this.addContender(i)
    })
  }

  addContender(index: number) {
    const { texts, levels, offer, randomEvents, difficulty } = this.arena
    const name = texts.contenders[index]
    const headStart = CONTENDERS.headStart[index]
    const contender = this.addBot({ name, contender: CONTENDER_IDS[index] })
    const mostSeconds = Math.max(0, ...[...offer.secondsHeld].filter(([holder]) => holder !== name).map(([, seconds]) => seconds))
    if (headStart && !offer.secondsHeld.has(name)) {
      offer.secondsHeld.set(name, mostSeconds * headStart)
      randomEvents.announce(fill(texts.latecomer, { name, n: Math.round(mostSeconds * headStart) }))
    }
    contender.stats.health = Math.round(mix(CONTENDERS.health, HARDEST.contenderHealth, difficulty))
    contender.health = contender.maxHealth
    const levelEvery = mix(CONTENDER_LEVEL_EVERY, HARDEST.contenderLevelEvery, difficulty)
    for (let i = 0; i < Math.floor(mostSeconds / levelEvery); i++) levels.takeRandomUpgrade(contender)
    return contender
  }

  private addBot(look: { name: string, lookId?: string, contender?: TContender }) {
    const { levels, physicsZones, elapsedSeconds } = this.arena
    const { x, y, width } = this.newcomerPlatform()
    const bot = new Applicant({ ...look, scene: this.arena, x: x + width * Math.random(), y: y - 90, isPlayer: false })
    bot.nextShot = elapsedSeconds + randomBetween([0.8, 2])
    bot.nextSkill = elapsedSeconds + randomBetween(BOT_SKILL_EVERY) / 2
    const levelsGained = randomInteger(0, Math.floor(elapsedSeconds / NEWCOMER_LEVEL_EVERY))
    for (let i = 0; i < levelsGained; i++) levels.takeRandomUpgrade(bot)
    this.list.push(bot)
    physicsZones.push(bot.hitbox)
    return bot
  }

  private newcomerNickname() { return Math.random() < NICKNAMED_SHARE ? this.nicknames.pop() : undefined }

  private newcomerPlatform() {
    const { player, offer, elapsedSeconds } = this.arena
    const isStart = elapsedSeconds < FIRST_BOTS_SECONDS
    const minDistance = isStart ? 600 : 950
    const farPlatforms = PLATFORMS.filter(({ x, y, width }) => distance({ x: x + width / 2, y }, player) > minDistance)
    // Behind the edge of the screen, but close to the fight: from the far end of the map nobody gets there alive.
    return randomElement(farPlatforms.sort(byDistanceTo(isStart ? player : offer)).slice(0, 6))
  }

  private removeBurnt() {
    const { speech, physicsZones, elapsedSeconds } = this.arena
    for (const bot of this.list.filter(({ isBurnt, burntUntil }) => isBurnt && elapsedSeconds >= burntUntil)) {
      this.list.splice(this.list.indexOf(bot), 1)
      physicsZones.splice(physicsZones.indexOf(bot.hitbox), 1)
      for (const other of this.list) if (other.target === bot) other.target = undefined
      speech.stop(bot)
      bot.destroy()
    }
  }

  private enrageClosest() {
    const { player, offer, skills, speech, texts, elapsedSeconds } = this.arena
    if (!offer.isHeldBy(player)) this.nextRageAt = elapsedSeconds + RAGE.after
    if (elapsedSeconds < this.nextRageAt) return
    this.nextRageAt = elapsedSeconds + randomBetween(RAGE.every)
    this.arena.log('rage')
    const furiousBots = this.list.filter(bot => !bot.isBurnt && !bot.isContender).sort(byDistanceTo(player)).slice(0, RAGE.bots)
    furiousBots.forEach((bot, i) => {
      bot.furiousUntil = elapsedSeconds + RAGE.seconds
      bot.target = player
      if (i < RAGE.jumpers) skills.scheduleSilentJump({ from: bot, to: player, at: elapsedSeconds + DIRECT.botWarning * (i + 1) })
      if (i < 3) speech.say(bot, i === 0 ? texts.alreadyRed : randomElement(texts.rage), 1.6)
    })
    if (furiousBots.length) sounds.siren()
  }

  private steer(bot: Applicant) {
    const { hr, player, offer, elapsedSeconds } = this.arena
    bot.isFurious = elapsedSeconds < bot.furiousUntil && offer.isHeldBy(player)
    if (offer.isHeldBy(bot)) {
      bot.runAwayFrom([hr, player], elapsedSeconds)
      this.attack(bot, this.chooseTarget(bot))
      return
    }
    if (elapsedSeconds >= bot.nextThought || (bot.target && isBurntOut(bot.target))) this.think(bot)
    this.move(bot)
    this.attack(bot, bot.target)
  }

  private think(bot: Applicant) {
    const { player, offer, decoy, elapsedSeconds } = this.arena
    bot.target = decoy.lureOf(bot.isFurious ? player : this.chooseTarget(bot))
    bot.offset = randomInteger(180, 420) * (Math.random() < 0.5 ? -1 : 1)
    bot.nextThought = elapsedSeconds + randomBetween(bot.target ? [0.8, 1.6] : [2, 4])
    // Nobody in sight: go where the offer is, otherwise a small crowd wanders along the edges of the map.
    if (!bot.target) bot.destination = randomElement(spotsAbovePlatforms(73).sort(byDistanceTo(offer)).slice(0, IDLE_SPOTS))
    else if (Math.random() < 0.3) bot.jump()
  }

  private move(bot: Applicant) {
    const { offer, randomEvents, elapsedSeconds } = this.arena
    const { target, destination } = bot
    const benefits = randomEvents.benefitsFor(bot)
    if (!offer.holder && (bot.isContender || distance(bot, offer) < SIGHT_DISTANCE)) bot.goTo(offer.x, offer.y, elapsedSeconds)
    else if (benefits) bot.goTo(benefits.x, benefits.y, elapsedSeconds)
    else if (target) bot.goTo(clamp(target.x + bot.offset, 60, WORLD.width - 60), target.y, elapsedSeconds)
    else bot.goTo(destination.x, destination.y, elapsedSeconds)
  }

  private attack(bot: Applicant, target?: Actor) {
    const { shots, player, texts, elapsedSeconds, difficulty } = this.arena
    if (!target || distance(target, bot) > SIGHT_DISTANCE || elapsedSeconds < bot.nextShot) return
    if (elapsedSeconds >= bot.nextSkill) {
      this.useSkill(bot, target)
      return
    }
    const { shotSpeed, spread } = bot.isContender ? CONTENDERS : { shotSpeed: APPLICANT.botShotSpeed, spread: 50 }
    const to = { x: target.x + randomBetween([-spread, spread]), y: target.y + randomBetween([-spread, spread]) }
    const speed = target === player ? shotSpeed * mix(1, HARDEST.shotSpeed, difficulty) : shotSpeed
    shots.throwVolley({ from: bot, to, speed, target }, texts.pitches)
    if (bot.contender) this.shout(bot, bot.contender)
    bot.direction = target.x < bot.x ? -1 : 1
    const rageFactor = bot.isFurious ? RAGE.fireEvery : 1
    const pause = randomBetween(APPLICANT.botFireEvery) * (target === player ? mix(1, HARDEST.fireEvery, difficulty) : 1)
    bot.nextShot = elapsedSeconds + pause * bot.stats.fireEvery * rageFactor
  }

  private shout(bot: Applicant, contender: TContender) {
    const { speech, texts, elapsedSeconds } = this.arena
    if (elapsedSeconds < (this.nextShoutAt.get(contender) ?? 0) || speech.isSpeaking(bot)) return
    this.nextShoutAt.set(contender, elapsedSeconds + randomBetween(CONTENDER_SHOUTS_EVERY))
    speech.say(bot, randomElement(texts.contenderShouts[contender]), 1.6)
  }

  private useSkill(bot: Applicant, target: Actor) {
    const { player, skills, elapsedSeconds } = this.arena
    const isPlayerHidden = target === player && elapsedSeconds < this.calmUntil
    bot.nextSkill = elapsedSeconds + randomBetween(BOT_SKILL_EVERY) * bot.stats.directCooldown / DIRECT.cooldown
    bot.nextShot = elapsedSeconds + 1.2
    if (isPlayerHidden || Math.random() < 0.5) skills.startSpam(bot, () => target, SPAM.botWarning)
    else skills.startDirectJump({ from: bot, to: target, at: elapsedSeconds + DIRECT.botWarning })
  }

  private chooseTarget(bot: Applicant): Actor | undefined {
    const { hr, everyone, offer } = this.arena
    if (bot.isContender && offer.holder && !offer.isHeldBy(bot)) return offer.holder
    const [target] = everyone
      .filter(actor => actor !== bot && !isBurntOut(actor) && (actor !== hr || offer.isHeldBy(hr)))
      .filter(actor => distance(actor, bot) < this.noticeDistance(actor) && this.countAttackers(actor, bot) < this.maxAttackers(actor))
      .sort((a, b) => this.targetCost(a, bot) - this.targetCost(b, bot))
    return target
  }

  private countAttackers(actor: Actor, exceptBot: Applicant) {
    return this.list.filter(bot => bot !== exceptBot && !bot.isBurnt && bot.target === actor).length
  }

  private noticeDistance(actor: Actor) {
    const { offer, player } = this.arena
    if (offer.isHeldBy(actor)) return Infinity
    return actor === player ? SIGHT_DISTANCE : FEUD_DISTANCE
  }

  private maxAttackers(actor: Actor) {
    const { offer, hr, player } = this.arena
    if (!offer.isHeldBy(actor)) return MAX_ATTACKERS.usual
    if (actor === hr) return MAX_ATTACKERS.hr
    return actor === player ? MAX_ATTACKERS.player : MAX_ATTACKERS.offerHolder
  }

  private targetCost(actor: Actor, bot: Applicant) {
    const { offer, player } = this.arena
    const holderBonus = offer.isHeldBy(actor) ? 700 : 0
    const playerBonus = actor === player ? PLAYER_PRIORITY_DISTANCE : 0
    return distance(actor, bot) - holderBonus - playerBonus
  }
}
