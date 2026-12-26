import type Phaser from 'phaser'
import type { Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { WORLD } from '../config.ts'
import { clamp, distance } from '../geometry.ts'
import { moan } from '../sound.ts'
import { bubbleKey, place } from '../textures.ts'

const HEARING_DISTANCE = 1100

export class Speech {
  private readonly arena: Arena
  private readonly bubbles = new Map<Actor, { image: Phaser.GameObjects.Image, until: number }>()

  constructor(arena: Arena) {
    this.arena = arena
  }

  say(actor: Actor, text: string, seconds: number) {
    const { texts, hr, player, elapsedSeconds } = this.arena
    this.stop(actor)
    const key = bubbleKey(text, -1)
    const isAngry = text === texts.alreadyRed || texts.rage.includes(text)
    const image = place(this.arena.add.image(actor.x, 0, key), key).setDepth(38)
    image.setScale(image.scale * this.bubbleScale(actor, text, isAngry))
    this.bubbles.set(actor, { image, until: elapsedSeconds + seconds })
    if (isAngry) moan({ who: 'fury', speed: 0.7 })
    else moan({
      who: actor === hr ? 'hr' : 'applicant',
      speed: actor === hr ? 0.9 : actor.voiceSpeed,
      volume: 1 - distance(actor, player) / HEARING_DISTANCE,
    })
  }

  stop(actor: Actor) {
    this.bubbles.get(actor)?.image.destroy()
    this.bubbles.delete(actor)
  }

  isSpeaking(actor: Actor) { return this.bubbles.has(actor) }

  redraw() {
    for (const [actor, { image, until }] of this.bubbles) {
      if (this.arena.elapsedSeconds > until) {
        this.stop(actor)
        continue
      }
      const halfWidth = image.displayWidth / 2
      const heightAboveFeet = (this.arena.offer.isHeldBy(actor) ? 262 : 224) * actor.figureScale + (actor === this.arena.hr ? 12 : 0)
      image.setPosition(clamp(actor.x + 40, halfWidth, WORLD.width - halfWidth), Math.max(actor.feet - heightAboveFeet, 30))
    }
  }

  private bubbleScale(actor: Actor, text: string, isAngry: boolean) {
    const { hr, player, texts } = this.arena
    if (actor === hr && text === texts.alreadyRed) return 1.7
    if (isAngry) return 1.1
    return actor === player || actor === hr ? 1 : 0.8
  }
}
