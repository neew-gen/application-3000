import { Applicant, isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { APPLICANT, BOT_SKILL_EVERY, DIRECT, MAX_ATTACKERS, NEWCOMER_LEVEL_EVERY, PLATFORMS, PLAYER_PRIORITY_DISTANCE, RAGE, SIGHT_DISTANCE, SPAM, WORLD } from '../config.ts'
import { byDistanceTo, clamp, distance, spotsAbovePlatforms } from '../geometry.ts'
import { randomBetween, randomElement, randomInteger } from '../random.ts'
import { crowdSize } from '../rules.ts'
import { sounds } from '../sound.ts'

const FIRST_BOTS_SECONDS = 8

export class Bots {
  readonly list: Applicant[] = []
  private readonly arena: Arena
  private nextNumber = 2
  private nextRageAt = 0

  constructor(arena: Arena) {
    this.arena = arena
  }

  update() {
    this.removeBurnt()
    this.addNewcomer()
    this.enrageClosest()
    for (const bot of this.list) if (!bot.isBurnt) this.steer(bot)
  }

  addNewcomer() {
    const { texts, speech, levels, physicsZones, elapsedSeconds } = this.arena
    if (this.list.length >= crowdSize(elapsedSeconds) - 1) return
    const platform = this.newcomerPlatform()
    const bot = new Applicant({
      scene: this.arena,
      name: `${texts.applicant}${this.nextNumber}`,
      sheetId: String(this.nextNumber % texts.sheets.length),
      x: platform.x + platform.width * Math.random(),
      y: platform.y - 90,
      isPlayer: false,
    })
    this.nextNumber += randomInteger(5, 60)
    bot.nextShot = elapsedSeconds + randomBetween([0.8, 2])
    bot.nextSkill = elapsedSeconds + randomBetween(BOT_SKILL_EVERY) / 2
    const levelsGained = randomInteger(0, Math.floor(elapsedSeconds / NEWCOMER_LEVEL_EVERY))
    for (let i = 0; i < levelsGained; i++) levels.takeRandomUpgrade(bot)
    this.list.push(bot)
    physicsZones.push(bot.hitbox)
    if (Math.random() < 0.35) speech.say(bot, randomElement(texts.pitches), 1.2)
  }

  private newcomerPlatform() {
    const { player, elapsedSeconds } = this.arena
    const isStart = elapsedSeconds < FIRST_BOTS_SECONDS
    const minDistance = isStart ? 600 : 950
    const farPlatforms = PLATFORMS.filter(({ x, y, width }) => distance({ x: x + width / 2, y }, player) > minDistance)
    if (!isStart) return randomElement(farPlatforms)
    return randomElement(farPlatforms.sort(byDistanceTo(player)).slice(0, 6))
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
    const furiousBots = this.list.filter(bot => !bot.isBurnt).sort(byDistanceTo(player)).slice(0, RAGE.bots)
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
    const { player, elapsedSeconds } = this.arena
    bot.target = bot.isFurious ? player : this.chooseTarget(bot)
    bot.offset = randomInteger(180, 420) * (Math.random() < 0.5 ? -1 : 1)
    bot.nextThought = elapsedSeconds + randomBetween(bot.target ? [0.8, 1.6] : [2, 4])
    if (!bot.target) bot.destination = randomElement(spotsAbovePlatforms(73))
    else if (Math.random() < 0.3) bot.jump()
  }

  private move(bot: Applicant) {
    const { offer, elapsedSeconds } = this.arena
    const { target, destination } = bot
    if (!offer.holder && distance(bot, offer) < SIGHT_DISTANCE) bot.goTo(offer.x, offer.y, elapsedSeconds)
    else if (target) bot.goTo(clamp(target.x + bot.offset, 60, WORLD.width - 60), target.y, elapsedSeconds)
    else bot.goTo(destination.x, destination.y, elapsedSeconds)
  }

  private attack(bot: Applicant, target?: Actor) {
    const { shots, texts, elapsedSeconds } = this.arena
    if (!target || distance(target, bot) > SIGHT_DISTANCE || elapsedSeconds < bot.nextShot) return
    if (elapsedSeconds >= bot.nextSkill) {
      this.useSkill(bot, target)
      return
    }
    const to = { x: target.x + randomBetween([-50, 50]), y: target.y + randomBetween([-50, 50]) }
    shots.throwVolley({ from: bot, to, speed: APPLICANT.botShotSpeed, target }, texts.pitches)
    bot.direction = target.x < bot.x ? -1 : 1
    const rageFactor = bot.isFurious ? RAGE.fireEvery : 1
    bot.nextShot = elapsedSeconds + randomBetween(APPLICANT.botFireEvery) * bot.stats.fireEvery * rageFactor
  }

  private useSkill(bot: Applicant, target: Actor) {
    const { skills, elapsedSeconds } = this.arena
    bot.nextSkill = elapsedSeconds + randomBetween(BOT_SKILL_EVERY) * bot.stats.directCooldown / DIRECT.cooldown
    bot.nextShot = elapsedSeconds + 1.2
    if (Math.random() < 0.5) skills.startSpam(bot, () => target, SPAM.botWarning)
    else skills.startDirectJump({ from: bot, to: target, at: elapsedSeconds + DIRECT.botWarning })
  }

  private chooseTarget(bot: Applicant): Actor | undefined {
    const { hr, everyone, offer } = this.arena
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
    if (!offer.isHeldBy(actor)) return SIGHT_DISTANCE
    return actor === player ? Infinity : SIGHT_DISTANCE * 1.6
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
