import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { HR_EXPERIENCE } from '../config.ts'
import { sounds } from '../sound.ts'
import { HR_UPGRADES, UPGRADES, levelCost, offerUpgrades, playerCards, shoutOf, type IUpgrade } from '../upgrades.ts'

export class Levels {
  choices: IUpgrade[] = []
  private readonly arena: Arena

  constructor(arena: Arena) {
    this.arena = arena
  }

  gainExperience(actor: Actor, amount = actor === this.arena.hr ? HR_EXPERIENCE : 1) {
    if (!actor.hitbox.active) return
    actor.experience += amount
    const cost = levelCost(actor.level)
    if (actor.experience < cost) return
    actor.experience -= cost
    if (actor === this.arena.player) this.offerCards()
    else this.improveAndShout(actor)
  }

  takeRandomUpgrade(actor: Actor): IUpgrade | undefined {
    const [upgrade] = offerUpgrades(actor.takenUpgrades, actor === this.arena.hr ? HR_UPGRADES : UPGRADES)
    if (!upgrade) return undefined
    actor.applyUpgrade(upgrade)
    actor.level++
    return upgrade
  }

  choose(id: string) {
    const chosen = this.choices.find(upgrade => upgrade.id === id)
    if (!chosen) return
    this.arena.player.applyUpgrade(chosen)
    this.arena.log('card', id)
    this.choices = []
    this.arena.startTime()
    this.arena.game.events.emit('level-chosen')
  }

  healEveryone() {
    const { everyone, elapsedSeconds } = this.arena
    for (const actor of everyone) {
      const { healEvery } = actor.stats
      if (isBurntOut(actor) || healEvery === Infinity || elapsedSeconds < actor.nextHeal) continue
      actor.health = Math.min(actor.maxHealth, actor.health + 1)
      actor.nextHeal = elapsedSeconds + healEvery
    }
  }

  private improveAndShout(actor: Actor) {
    const { hr, texts, speech } = this.arena
    const upgrade = this.takeRandomUpgrade(actor)
    if (upgrade) speech.say(actor, shoutOf(upgrade.id, texts, actor === hr), 1.6)
  }

  private offerCards() {
    const { player } = this.arena
    player.level++
    this.choices = playerCards(player.takenUpgrades, player.level)
    if (!this.choices.length) return
    this.arena.log('cards', this.choices.map(({ id }) => id))
    this.arena.stopTime()
    sounds.offer()
    this.arena.game.events.emit('level-up', this.choices, player.level)
  }
}
