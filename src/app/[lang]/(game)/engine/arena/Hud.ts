import type Phaser from 'phaser'
import { fill } from '@/i18n/fill'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { ROUND, VIEW } from '../config.ts'
import { angleBetween, clamp, distance, pointInDirection, type IPoint } from '../geometry.ts'
import { placings } from '../rules.ts'
import { place } from '../textures.ts'
import { levelCost } from '../upgrades.ts'

const INK = 0x221c26
const RED = 0xe5303c
const YELLOW = 0xffd21f
const GREEN = 0x46b85c
const BLUE = 0x2b5fc4
const LIGHT_BLUE = 0x58b4e8
const GREY = 0x6d6472

const PANEL_TOP = VIEW.height - 64
const PANEL_MIDDLE = PANEL_TOP + 23
const PANEL_BUTTON = { width: 170, height: 46, radius: 12 }
const POINTER_ROOM = 110
const SKILL_KEYS = ['Q', 'E'] as const

const pointerShift = (y: number) => y > VIEW.height / 2 ? -POINTER_ROOM : POINTER_ROOM

export class Hud {
  private readonly arena: Arena
  private readonly healthBars: Phaser.GameObjects.Graphics
  private readonly panelBars: Phaser.GameObjects.Graphics
  private readonly playerArrow: Phaser.GameObjects.Image
  private readonly offerPointer: Phaser.GameObjects.Image
  private readonly offerPointerIcon: Phaser.GameObjects.Image
  private readonly benefitsPointer: Phaser.GameObjects.Image
  private readonly benefitsPointerIcon: Phaser.GameObjects.Image
  private readonly clockText: Phaser.GameObjects.Text
  private readonly counterText: Phaser.GameObjects.Text
  private readonly offerText: Phaser.GameObjects.Text
  private readonly scoreText: Phaser.GameObjects.Text
  private readonly levelText: Phaser.GameObjects.Text
  private readonly hintText: Phaser.GameObjects.Text
  private readonly skillTexts: Phaser.GameObjects.Text[]

  constructor(arena: Arena) {
    this.arena = arena
    this.playerArrow = place(arena.add.image(0, 0, 'arrow'), 'arrow').setDepth(40)
    this.healthBars = arena.add.graphics().setDepth(39)
    place(arena.add.image(0, 0, 'header'), 'header').setScrollFactor(0).setDepth(90)
    this.panelBars = arena.add.graphics().setScrollFactor(0).setDepth(91)
    this.clockText = this.addText(800, 40, 36).setOrigin(0.5)
    this.counterText = this.addText(1560, 40, 30).setOrigin(1, 0.5)
    this.offerText = this.addText(300, 42, 22).setOrigin(0, 0.5)
    this.scoreText = this.addText(885, 42, 22).setOrigin(0, 0.5)
    this.levelText = this.addText(530, PANEL_MIDDLE, 20).setOrigin(0.5)
    this.skillTexts = [710, 890].map(x => this.addText(x, PANEL_MIDDLE, 20).setOrigin(0.5))
    this.hintText = this.addText(800, 122, 30).setOrigin(0.5).setStroke('#221c26', 10)
    this.offerPointer = place(arena.add.image(0, 0, 'pointer'), 'pointer').setScrollFactor(0).setDepth(80)
    this.offerPointerIcon = place(arena.add.image(0, 0, 'offer'), 'offer').setScrollFactor(0).setDepth(81)
    this.benefitsPointer = place(arena.add.image(0, 0, 'pointer'), 'pointer').setScrollFactor(0).setDepth(78)
    this.benefitsPointerIcon = place(arena.add.image(0, 0, 'benefits'), 'benefits').setOrigin(0.5).setScrollFactor(0).setDepth(79)
    // On a phone the buttons under the thumbs take this place, see TouchControls.tsx.
    if (arena.isOnPhone) this.levelText.setVisible(false)
    else this.addPauseButton()
  }

  updateTexts(secondsLeft: number) {
    const { texts, player, offer, randomEvents, applicationsThrown } = this.arena
    const isEnding = secondsLeft <= ROUND.sirenAt
    const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
    const endingHint = offer.isHeldBy(player) ? texts.keepIt : texts.finishThem
    this.clockText.setText(clock).setColor(isEnding ? '#ffd21f' : '#ffffff')
    this.counterText.setText(fill(texts.counter, { n: applicationsThrown }))
    this.offerText.setText(this.offerNews())
    this.updateScore()
    this.levelText.setText(fill(texts.level, { n: player.level }))
    this.hintText.setText(isEnding ? endingHint : randomEvents.news)
  }

  redraw() {
    this.redrawPlayerArrow()
    this.healthBars.clear()
    const actorsInFight = this.arena.everyone.filter(actor => !isBurntOut(actor))
    for (const actor of actorsInFight) this.drawHealth(actor)
    for (const actor of actorsInFight) this.drawShield(actor)
    if (this.arena.decoy.actor) this.drawShield(this.arena.decoy.actor)
    this.panelBars.clear()
    this.drawExperience()
    if (!this.arena.isOnPhone) {
      this.drawLevel()
      SKILL_KEYS.forEach((key, i) => this.drawSkill(key, i))
    }
    this.redrawOfferPointer()
    this.redrawBenefitsPointer()
  }

  private addText(x: number, y: number, fontSize: number) {
    return this.arena.add
      .text(x, y, '', { fontFamily: 'Arial, sans-serif', fontStyle: 'bold', color: '#ffffff', fontSize })
      .setResolution(2)
      .setScrollFactor(0)
      .setDepth(92)
  }

  private addPauseButton() {
    const { add, texts } = this.arena
    const button = add.rectangle(1500, PANEL_MIDDLE, 150, 46, INK).setRounded(12).setScrollFactor(0).setDepth(91)
    button.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.arena.pause())
    this.addText(1500, PANEL_MIDDLE, 20).setOrigin(0.5).setText(`Esc  ${texts.pause}`)
  }

  /** The round is a race for seconds: yours against whoever is ahead of the others. */
  private updateScore() {
    const { texts, player, hr, offer } = this.arena
    const [rival] = placings(offer.secondsHeld).filter(({ name }) => name !== player.name)
    const own = offer.secondsHeld.get(player.name) ?? 0
    const rivalSeconds = rival?.seconds ?? 0
    this.scoreText
      .setText(fill(texts.score, { own: own.toFixed(1), rival: rival?.name ?? hr.name, seconds: rivalSeconds.toFixed(1) }))
      .setColor(own > rivalSeconds ? '#ffd21f' : '#ffffff')
  }

  private offerNews(): string {
    const { texts, player, offer } = this.arena
    const { holder, receiver } = offer
    const envy = offer.envyLevelOf(player)
    if (holder === player) return envy > 1 ? fill(texts.envied, { n: envy }) : texts.run
    if (holder) return fill(texts.offerAt, { name: holder.name })
    if (!receiver) return texts.offerFree
    return receiver === player ? texts.offerComes : fill(texts.offerCaught, { name: receiver.name })
  }

  private redrawPlayerArrow() {
    const { player, offer, speech, elapsedSeconds } = this.arena
    const isVisible = !player.isBurnt && !offer.isHeldBy(player) && !speech.isSpeaking(player)
    this.playerArrow.setPosition(player.x, player.feet - 190 + Math.sin(elapsedSeconds * 6) * 4).setVisible(isVisible)
  }

  private drawHealth(actor: Actor) {
    const { hr, offer } = this.arena
    const isHr = actor === hr
    if (isHr && !offer.isHeldBy(hr)) return
    const width = isHr ? 98 : 48 * actor.figureScale ** 2
    const left = actor.x - width / 2
    const top = actor.feet - (isHr ? 176 : 168 * actor.figureScale)
    const cellWidth = width / actor.maxHealth
    this.healthBars.fillStyle(INK).fillRect(left - 3, top - 3, width + 5, 12)
    this.healthBars.fillStyle(this.healthColor(actor))
    for (let i = 0; i < actor.health; i++) {
      this.healthBars.fillRect(left + i * cellWidth, top, cellWidth - Math.min(2, cellWidth / 3), 6)
    }
    this.drawLevelDots(actor, top - 13)
  }

  private healthColor(actor: Actor) {
    if (actor === this.arena.hr) return RED
    return actor === this.arena.player ? YELLOW : GREEN
  }

  private drawLevelDots({ x, level }: Actor, y: number) {
    for (let i = 1; i < level; i++) {
      const dotX = x + (i - level / 2) * 13
      this.healthBars.fillStyle(INK).fillCircle(dotX, y, 7).fillStyle(YELLOW).fillCircle(dotX, y, 4)
    }
  }

  private drawShield({ x, y, shieldUntil }: Actor) {
    const { elapsedSeconds } = this.arena
    if (elapsedSeconds >= shieldUntil) return
    const radius = 104 + Math.sin(elapsedSeconds * 18) * 4
    this.healthBars.fillStyle(LIGHT_BLUE, 0.25).fillCircle(x, y - 4, radius)
    this.healthBars.lineStyle(6, BLUE).strokeCircle(x, y - 4, radius)
  }

  private drawExperience() {
    const { experience, level } = this.arena.player
    this.panelBars.fillStyle(INK).fillRect(0, VIEW.header, VIEW.width, 12)
    this.panelBars.fillStyle(YELLOW).fillRect(0, VIEW.header + 2, VIEW.width * experience / levelCost(level), 7)
  }

  private drawLevel() {
    const { width, height, radius } = PANEL_BUTTON
    this.panelBars.fillStyle(INK).fillRoundedRect(445, PANEL_TOP, width, height, radius)
  }

  private drawSkill(key: typeof SKILL_KEYS[number], index: number) {
    const { skills, texts } = this.arena
    const { width, height, radius } = PANEL_BUTTON
    const name = skills.nameOf(key)
    const readyShare = skills.readyShare(name)
    const readyColor = name === 'sick' || name === 'move' ? BLUE : RED
    const left = 625 + index * 180
    this.skillTexts[index].setText(`${key}  ${texts.skills[name]}`)
    this.panelBars.fillStyle(INK).fillRoundedRect(left, PANEL_TOP, width, height, radius)
    this.panelBars.fillStyle(readyShare === 1 ? readyColor : GREY)
    this.panelBars.fillRoundedRect(left + 4, PANEL_TOP + 4, Math.max(18, (width - 8) * readyShare), height - 8, 9)
  }

  private redrawOfferPointer() {
    const { onScreen, edge, isOutside } = this.locate(this.arena.offer)
    this.offerPointer.setVisible(isOutside)
    this.offerPointerIcon.setVisible(isOutside)
    if (!isOutside) return
    this.offerPointerIcon.setPosition(edge.x, edge.y)
    this.turnPointer(this.offerPointer, edge, onScreen)
  }

  private redrawBenefitsPointer() {
    const { benefits } = this.arena.randomEvents
    const { onScreen, edge, isOutside } = this.locate(benefits ?? this.arena.player)
    const isVisible = !!benefits && isOutside
    this.benefitsPointer.setVisible(isVisible)
    this.benefitsPointerIcon.setVisible(isVisible)
    if (!isVisible) return
    if (this.offerPointerIcon.visible && distance(edge, this.offerPointerIcon) < POINTER_ROOM) {
      edge.y = this.offerPointerIcon.y + pointerShift(edge.y)
    }
    this.benefitsPointerIcon.setPosition(edge.x, edge.y)
    this.turnPointer(this.benefitsPointer, edge, onScreen)
  }

  private turnPointer(pointer: Phaser.GameObjects.Image, edge: IPoint, target: IPoint) {
    const angle = angleBetween(edge, target)
    const { x, y } = pointInDirection(edge, angle, 40)
    pointer.setPosition(x, y).setRotation(angle)
  }

  private locate({ x, y }: IPoint) {
    const { cameras, scale, isOnPhone } = this.arena
    const onScreen = { x: x - cameras.main.scrollX, y: y - cameras.main.scrollY }
    const isOutside = onScreen.x < 0 || onScreen.x > VIEW.width || onScreen.y < VIEW.header || onScreen.y > scale.height
    // On a phone the pause button is in the right corner.
    const rightEdge = VIEW.width - (isOnPhone ? 220 : 80)
    const edge = { x: clamp(onScreen.x, 80, rightEdge), y: clamp(onScreen.y, VIEW.header + 70, scale.height - 110) }
    return { onScreen, edge, isOutside }
  }
}
