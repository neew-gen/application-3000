import type Phaser from 'phaser'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { FILTERS, HR, HR_HOLDER_DISTANCE, IGNORE, SIGHT_DISTANCE, TEST_TASK, WORLD } from '../config.ts'
import { byDistanceTo, clamp, distance } from '../geometry.ts'
import { place } from '../textures.ts'

interface ITestTask { x: number, y: number, landsAt: number, form: Phaser.GameObjects.Image, mark: Phaser.GameObjects.Ellipse }

const CALM_SECONDS = 3
const FIRST_SHOT_AT = 2.5

export class HrBehaviour {
  testTasks: ITestTask[] = []
  private readonly arena: Arena
  private readonly skillReadyAt = { filters: 0, ignore: 0, testTask: 0 }

  constructor(arena: Arena) {
    this.arena = arena
  }

  update() {
    const { hr, offer, everyone, elapsedSeconds } = this.arena
    if (elapsedSeconds < hr.stunnedUntil) return
    const visibleApplicants = everyone
      .filter(actor => actor !== hr && !isBurntOut(actor) && distance(actor, hr) < SIGHT_DISTANCE)
      .sort(byDistanceTo(hr))
    if (offer.isHeldBy(hr)) {
      if (elapsedSeconds > CALM_SECONDS) hr.runAwayFrom(visibleApplicants, elapsedSeconds)
      this.defend()
    }
    else {
      this.chaseOffer()
      this.giveTestTask()
    }
    if (elapsedSeconds >= Math.max(hr.nextShot, FIRST_SHOT_AT)) this.shoot(visibleApplicants)
  }

  dropTestTasks() { this.testTasks = this.testTasks.filter(testTask => this.isStillFalling(testTask)) }

  beCaughtOffGuard() {
    this.skillReadyAt.filters = Math.max(this.skillReadyAt.filters, this.arena.elapsedSeconds + FILTERS.lateAfterJump)
  }

  losePatience(by: Actor) {
    const { hr, player, offer, levels, speech, texts, cameras, elapsedSeconds } = this.arena
    offer.passFromHolder(by)
    levels.gainExperience(by)
    hr.stunnedUntil = elapsedSeconds + 1.2
    hr.hitbox.body.setVelocity(0, 0)
    speech.say(hr, texts.alreadyRed, 2.2)
    if (distance(hr, player) < SIGHT_DISTANCE) cameras.main.shake(350, 0.009)
  }

  private chaseOffer() {
    const { hr, offer, decoy, elapsedSeconds } = this.arena
    const holder = decoy.lureOf(offer.holder)
    if (!holder) {
      hr.goTo(offer.x, offer.y, elapsedSeconds)
      return
    }
    const side = hr.x < holder.x ? -1 : 1
    hr.goTo(clamp(holder.x + side * HR_HOLDER_DISTANCE, 60, WORLD.width - 60), holder.y, elapsedSeconds)
  }

  private shoot(visibleApplicants: Actor[]) {
    const { hr, offer, shots, decoy, texts, elapsedSeconds } = this.arena
    const target = decoy.lureOf(visibleApplicants.find(actor => offer.isHeldBy(actor)) ?? visibleApplicants[0])
    if (!target) return
    shots.throwVolley({ from: hr, to: target, speed: HR.shotSpeed }, texts.refusals)
    hr.direction = target.x < hr.x ? -1 : 1
    hr.nextShot = elapsedSeconds + (hr.hasOffer ? HR.fireEvery : HR.angryFireEvery) * hr.stats.fireEvery
  }

  private defend() {
    const { hr, skills, speech, texts, elapsedSeconds } = this.arena
    const healthShare = hr.health / hr.maxHealth
    if (healthShare < IGNORE.health && elapsedSeconds >= this.skillReadyAt.ignore) {
      this.skillReadyAt.ignore = elapsedSeconds + IGNORE.cooldown
      skills.relocate(hr, texts.ignore)
      hr.hitbox.body.setVelocity(0, 0)
      hr.stunnedUntil = elapsedSeconds + IGNORE.outOfBreath
    }
    else if (healthShare < FILTERS.health && elapsedSeconds >= this.skillReadyAt.filters) {
      this.skillReadyAt.filters = elapsedSeconds + FILTERS.cooldown
      hr.shieldUntil = elapsedSeconds + FILTERS.seconds
      speech.say(hr, texts.filters, 1.4)
    }
  }

  private giveTestTask() {
    const { hr, offer, decoy, speech, texts, add, elapsedSeconds } = this.arena
    const holder = decoy.lureOf(offer.holder)
    if (!holder || elapsedSeconds < this.skillReadyAt.testTask || distance(holder, hr) > SIGHT_DISTANCE) return
    this.skillReadyAt.testTask = elapsedSeconds + TEST_TASK.cooldown
    speech.say(hr, texts.task, 1.2)
    const { x, feet } = holder
    const mark = add.ellipse(x, feet, TEST_TASK.reach * 2, 22, 0xe5303c, 0.55).setStrokeStyle(4, 0x221c26).setDepth(9)
    const form = place(add.image(x, 0, 'form'), 'form').setDepth(37).setVisible(false)
    this.testTasks.push({ x, y: feet, landsAt: elapsedSeconds + TEST_TASK.warning, form, mark })
  }

  private isStillFalling({ x, y, landsAt, form, mark }: ITestTask) {
    const { hr, everyone, shots, tweens, elapsedSeconds } = this.arena
    const secondsLeft = Math.max(0, landsAt - elapsedSeconds)
    form.setVisible(secondsLeft < TEST_TASK.fall).setY(y - TEST_TASK.height * secondsLeft / TEST_TASK.fall)
    if (secondsLeft > 0) return true
    for (const actor of everyone.filter(someone => this.isUnderTestTask(someone, x, y))) {
      shots.hit({ from: hr, velocityX: actor.x - x, damage: TEST_TASK.damage }, actor)
    }
    mark.destroy()
    tweens.add({ targets: form, scaleY: 0, alpha: 0, delay: 250, duration: 200, onComplete: () => form.destroy() })
    return false
  }

  private isUnderTestTask(actor: Actor, x: number, y: number) {
    const { hr, elapsedSeconds } = this.arena
    if (actor === hr || isBurntOut(actor) || elapsedSeconds < actor.untouchableUntil || elapsedSeconds < actor.shieldUntil) return false
    return Math.abs(actor.x - x) <= TEST_TASK.reach && Math.abs(actor.feet - y) <= 110
  }
}
