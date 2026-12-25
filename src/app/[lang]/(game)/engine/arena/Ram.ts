import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { RAM } from '../config.ts'

/** The golden card "ram": the player knocks down whoever is in the way. */
export class Ram {
  private readonly nextHitAt = new WeakMap<Actor, number>()
  private readonly arena: Arena

  constructor(arena: Arena) {
    this.arena = arena
  }

  update() {
    const { everyone, player, shots, elapsedSeconds } = this.arena
    if (!player.stats.rams || player.isBurnt || !player.isRunning) return
    for (const rival of everyone) {
      if (!this.canRam(rival)) continue
      this.nextHitAt.set(rival, elapsedSeconds + RAM.every)
      shots.hit({ from: player, velocityX: player.direction, damage: RAM.damage }, rival)
      if (!isBurntOut(rival)) rival.knock(player.direction, elapsedSeconds, RAM.force)
    }
  }

  private canRam(rival: Actor) {
    const { player, hr, offer, elapsedSeconds } = this.arena
    if (rival === player || isBurntOut(rival) || (rival === hr && !offer.isHeldBy(hr))) return false
    if (elapsedSeconds < Math.max(rival.shieldUntil, rival.untouchableUntil, this.nextHitAt.get(rival) ?? 0)) return false
    const isCloseX = Math.abs(rival.x - player.x) < (player.hitbox.width + rival.hitbox.width) / 2
    const isCloseY = Math.abs(rival.y - player.y) < (player.hitbox.height + rival.hitbox.height) / 2
    return isCloseX && isCloseY
  }
}
