import { Applicant, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { DECOY_SECONDS } from '../config.ts'
import type { IPoint } from '../geometry.ts'

/** Stays where the player has relocated from: for a while everybody takes it for the player. */
export class Decoy {
  actor?: Applicant
  private until = 0
  private readonly arena: Arena

  constructor(arena: Arena) {
    this.arena = arena
  }

  leaveAt({ x, y }: IPoint) {
    const { player, bots, speech, texts, physicsZones, elapsedSeconds } = this.arena
    this.remove()
    this.actor = new Applicant({ scene: this.arena, name: player.name, sheetId: 'you', x, y, isPlayer: false })
    this.actor.direction = player.direction
    this.until = elapsedSeconds + DECOY_SECONDS
    // Relocated on sick leave: the decoy is ill till its end.
    if (elapsedSeconds < player.shieldUntil) this.actor.shieldUntil = this.until
    physicsZones.push(this.actor.hitbox)
    speech.say(this.actor, texts.hired, 1.6)
    for (const bot of bots.list) bot.target = this.lureOf(bot.target)
  }

  /** Whom the crowd really sees when it looks for the target. */
  lureOf(target?: Actor) { return target === this.arena.player ? this.actor ?? target : target }

  update() { if (this.actor && this.arena.elapsedSeconds >= this.until) this.remove() }

  private remove() {
    const { actor } = this
    if (!actor) return
    const { bots, speech, physicsZones } = this.arena
    physicsZones.splice(physicsZones.indexOf(actor.hitbox), 1)
    for (const bot of bots.list) if (bot.target === actor) bot.target = undefined
    speech.stop(actor)
    actor.destroy()
    this.actor = undefined
  }
}
