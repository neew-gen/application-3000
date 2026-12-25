import type { Arena } from '../Arena.ts'
import { randomElement } from '../random.ts'

export type TOpening = 'hr' | 'ground' | 'contender'
const OPENINGS: TOpening[] = ['hr', 'ground', 'contender']
/** The HR is further from it than the player, but does not have to look for the way up. */
const LYING_OFFER = { x: 2300, y: 500 }
const FAR_HR = { x: 4300, y: 990 }

/** Three ways to begin, so that the first seconds are not always the same. */
export const openRound = (arena: Arena, opening = randomElement(OPENINGS)) => {
  const { hr, offer, bots, randomEvents, texts } = arena
  arena.log('opening', opening)
  switch (opening) {
    case 'hr': return offer.giveTo(hr)
    case 'ground':
      hr.hitbox.body.reset(FAR_HR.x, FAR_HR.y)
      hr.hasOffer = false
      offer.lieAt(LYING_OFFER)
      return randomEvents.announce(texts.offerLies)
    case 'contender':
      offer.giveTo(bots.addContender(0))
      return randomEvents.announce(texts.contenderHired)
  }
}
