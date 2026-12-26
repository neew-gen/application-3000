import type Phaser from 'phaser'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { BENEFITS, EVENTS, LAYOFF, SIGHT_DISTANCE } from '../config.ts'
import { byDistanceTo, distance, pickFarApart, type IPoint } from '../geometry.ts'
import type { ICard } from '../map.ts'
import { randomBetween, randomElement, shuffled } from '../random.ts'
import { sounds } from '../sound.ts'
import { place } from '../textures.ts'

type TEvent = 'benefits' | 'layoff'
interface IBenefits extends IPoint { until: number, image: Phaser.GameObjects.Image }
interface ILayoff { card: ICard, vanishesAt: number, returnsAt: number }

const LAYOFF_TINT = 0xff5a52

/** Now and then something happens on the map, the same for everybody: benefits appear or a card disappears. */
export class RandomEvents {
  benefits: IBenefits[] = []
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
    const { elapsedSeconds, roundSeconds } = this.arena
    if (elapsedSeconds >= this.nextAt && elapsedSeconds < roundSeconds - EVENTS.quietEnding) this.startNext()
    this.updateBenefits()
    this.updateLayoff()
  }

  benefitsFor(actor: Actor): IPoint | undefined {
    const closest = this.closestBenefits(actor)
    return closest && distance(actor, closest) < SIGHT_DISTANCE ? closest : undefined
  }

  closestBenefits(point: IPoint): IPoint | undefined { return this.benefits.toSorted(byDistanceTo(point))[0] }

  dropBenefits() {
    const { cards, offer, add, texts, elapsedSeconds } = this.arena
    const places = cards.map(middleOf).filter(place => distance(place, offer) > BENEFITS.awayFromOffer)
    for (const chosen of pickFarApart(shuffled(places), BENEFITS.atOnce, BENEFITS.apart)) {
      const image = place(add.image(chosen.x, chosen.y, 'benefits'), 'benefits').setDepth(9)
      this.benefits.push({ x: chosen.x, y: chosen.y - 73, until: elapsedSeconds + BENEFITS.lasts, image })
    }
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
    const { everyone, levels, elapsedSeconds } = this.arena
    for (const benefits of [...this.benefits]) {
      benefits.image.setY(benefits.y + 58 + Math.sin(elapsedSeconds * 5) * 6)
      const taker = everyone.find(actor => !isBurntOut(actor) && distance(actor, benefits) < BENEFITS.reach)
      if (!taker && elapsedSeconds < benefits.until) continue
      benefits.image.destroy()
      this.benefits = this.benefits.filter(other => other !== benefits)
      if (!taker) continue
      this.arena.log('benefits', taker.name)
      levels.giveUpgrade(taker)
    }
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
