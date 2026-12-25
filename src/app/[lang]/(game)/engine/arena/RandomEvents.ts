import type Phaser from 'phaser'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { BENEFITS, EVENTS, LAYOFF, ROUND, SIGHT_DISTANCE } from '../config.ts'
import { byDistanceTo, distance, type IPoint } from '../geometry.ts'
import type { ICard } from '../map.ts'
import { randomBetween, randomElement } from '../random.ts'
import { sounds } from '../sound.ts'
import { place } from '../textures.ts'

type TEvent = 'benefits' | 'layoff'
interface IBenefits extends IPoint { until: number, image: Phaser.GameObjects.Image }
interface ILayoff { card: ICard, vanishesAt: number, returnsAt: number }

const LAYOFF_TINT = 0xff5a52

/** Now and then something happens on the map, the same for everybody: benefits appears or a card disappears. */
export class RandomEvents {
  benefits?: IBenefits
  private layoff?: ILayoff
  private headline = { text: '', until: 0 }
  private nextEvent: TEvent = randomElement(['benefits', 'layoff'])
  private nextAt = randomBetween(EVENTS.first)
  private readonly arena: Arena

  constructor(arena: Arena) {
    this.arena = arena
  }

  get news() { return this.arena.elapsedSeconds < this.headline.until ? this.headline.text : '' }

  update() {
    const { elapsedSeconds } = this.arena
    if (elapsedSeconds >= this.nextAt && elapsedSeconds < ROUND.seconds - EVENTS.quietEnding) this.startNext()
    this.updateBenefits()
    this.updateLayoff()
  }

  benefitsFor(actor: Actor): IPoint | undefined {
    const { benefits } = this
    return benefits && distance(actor, benefits) < SIGHT_DISTANCE ? benefits : undefined
  }

  dropBenefits() {
    const { cards, offer, add, texts, elapsedSeconds } = this.arena
    const { x, y, width } = randomElement(cards.filter(card => distance(middleOf(card), offer) > BENEFITS.awayFromOffer))
    const image = place(add.image(x + width / 2, y, 'benefits'), 'benefits').setDepth(9)
    this.benefits = { x: x + width / 2, y: y - 73, until: elapsedSeconds + BENEFITS.lasts, image }
    this.announce(texts.benefits)
  }

  layOffCard(card = this.cardNearOffer()) {
    const { texts, elapsedSeconds } = this.arena
    const vanishesAt = elapsedSeconds + LAYOFF.warning
    this.layoff = { card, vanishesAt, returnsAt: vanishesAt + LAYOFF.absence }
    this.announce(texts.layoff)
  }

  private startNext() {
    this.arena.log('event', this.nextEvent)
    this.nextAt = this.arena.elapsedSeconds + randomBetween(EVENTS.every)
    if (this.nextEvent === 'benefits') this.dropBenefits()
    else this.layOffCard()
    this.nextEvent = this.nextEvent === 'benefits' ? 'layoff' : 'benefits'
  }

  announce(text: string) {
    this.headline = { text, until: this.arena.elapsedSeconds + EVENTS.headline }
    sounds.news()
  }

  /** Where the offer is, there is the fight: a card far from everybody would vanish unnoticed. */
  private cardNearOffer() {
    const { cards, offer } = this.arena
    const byDistance = byDistanceTo(offer)
    return randomElement(cards.toSorted((a, b) => byDistance(middleOf(a), middleOf(b))).slice(0, LAYOFF.closestCards))
  }

  private updateBenefits() {
    const { benefits } = this
    if (!benefits) return
    const { everyone, levels, elapsedSeconds } = this.arena
    benefits.image.setY(benefits.y + 58 + Math.sin(elapsedSeconds * 5) * 6)
    const taker = everyone.find(actor => !isBurntOut(actor) && distance(actor, benefits) < BENEFITS.reach)
    if (!taker && elapsedSeconds < benefits.until) return
    benefits.image.destroy()
    this.benefits = undefined
    if (!taker) return
    this.arena.log('benefits', taker.name)
    levels.giveUpgrade(taker)
  }

  private updateLayoff() {
    if (!this.layoff) return
    const { elapsedSeconds } = this.arena
    const { card: { image, floor }, vanishesAt, returnsAt } = this.layoff
    const isGone = elapsedSeconds >= vanishesAt && elapsedSeconds < returnsAt
    if (isGone && floor.body.enable) sounds.crumple()
    floor.body.enable = !isGone
    image.setVisible(!isGone)
    if (elapsedSeconds < vanishesAt && Math.sin(elapsedSeconds * 18) > -0.3) image.setTint(LAYOFF_TINT)
    else image.clearTint()
    if (elapsedSeconds >= returnsAt) this.layoff = undefined
  }
}

const middleOf = ({ x, y, width }: ICard): IPoint => ({ x: x + width / 2, y })
