import type Phaser from 'phaser'
import { fill } from '@/i18n/fill'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { HEADER_BOXES, SIREN_AT, VIEW } from '../config.ts'
import { angleBetween, clamp, distance, pointInDirection, type IPoint } from '../geometry.ts'
import { place, skillKey } from '../textures.ts'
import { clockOf } from '../clock.ts'
import { levelCost } from '../upgrades.ts'
import { Race } from './Race.ts'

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
const SKILL_BUTTON = { left: 625, width: 220, step: 232, iconRoom: 54 }
const POINTER_ROOM = 110
const FACE_ROOM = 95
const SKILL_KEYS = ['Q', 'E'] as const

const BOX_PADDING = 16
/** Read in the middle of a fight: big, and jumps out when it changes. */
const HEADLINE = { y: 150, size: 46, width: 1200, popScale: 1.6, popMs: 260 }
const shrinkToFit = (text: Phaser.GameObjects.Text, width: number) => text.setScale(Math.min(1, width / text.width))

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
  private readonly race: Race
  private readonly levelText: Phaser.GameObjects.Text
  private readonly headline: Phaser.GameObjects.Text
  private readonly skillTexts: Phaser.GameObjects.Text[]
  private readonly skillIcons: Phaser.GameObjects.Image[]

  constructor(arena: Arena) {
    this.arena = arena
    this.playerArrow = place(arena.add.image(0, 0, 'arrow'), 'arrow').setDepth(40)
    this.healthBars = arena.add.graphics().setDepth(39)
    place(arena.add.image(0, 0, 'header'), 'header').setScrollFactor(0).setDepth(90)
    this.panelBars = arena.add.graphics().setScrollFactor(0).setDepth(91)
    this.clockText = this.addText(800, 40, 36).setOrigin(0.5)
    this.counterText = this.addText(HEADER_BOXES.counter.left + HEADER_BOXES.counter.width / 2, 40, 26).setOrigin(0.5)
    this.offerText = this.addText(HEADER_BOXES.offer.left + HEADER_BOXES.offer.width / 2, 40, 26).setOrigin(0.5)
    this.race = new Race(arena)
    this.levelText = this.addText(530, PANEL_MIDDLE, 20).setOrigin(0.5)
    const skillLefts = SKILL_KEYS.map((_, i) => SKILL_BUTTON.left + i * SKILL_BUTTON.step)
    this.skillTexts = skillLefts.map(left => this.addText(left + SKILL_BUTTON.iconRoom, PANEL_MIDDLE, 20).setOrigin(0, 0.5))
    this.skillIcons = skillLefts.map(left => arena.add.image(left - 12, PANEL_TOP - 9, skillKey('spam')).setScrollFactor(0).setDepth(92).setVisible(false))
    this.headline = this.addText(VIEW.width / 2, HEADLINE.y, HEADLINE.size).setOrigin(0.5).setStroke('#221c26', 14)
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
    const isEnding = secondsLeft <= SIREN_AT
    const clock = clockOf(secondsLeft)
    const endingHint = offer.isHeldBy(player) ? texts.keepIt : texts.finishThem
    const clockColor = isEnding ? '#ffd21f' : '#ffffff'
    this.clockText.setText(clock)
    // The same color again would still paint the text and send it to the video chip.
    if (this.clockText.style.color !== clockColor) this.clockText.setColor(clockColor)
    shrinkToFit(this.counterText.setText(fill(texts.counter, { n: applicationsThrown })), HEADER_BOXES.counter.width - BOX_PADDING * 2)
    shrinkToFit(this.offerText.setText(this.offerNews()), HEADER_BOXES.offer.width - BOX_PADDING * 2)
    this.race.update()
    this.levelText.setText(fill(texts.level, { n: player.level }))
    this.showHeadline(isEnding ? endingHint : randomEvents.news, isEnding)
  }

  redraw() {
    this.redrawPlayerArrow()
    this.healthBars.clear()
    const actorsInFight = this.arena.everyone.filter(actor => !isBurntOut(actor) && this.arena.isNearScreen(actor))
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

  private showHeadline(words: string, isEnding: boolean) {
    if (words === this.headline.text) return
    this.headline.setText(words).setColor(isEnding ? '#ffd21f' : '#ffffff')
    const scale = Math.min(1, HEADLINE.width / Math.max(1, this.headline.width))
    this.arena.tweens.killTweensOf(this.headline)
    this.arena.tweens.add({ targets: this.headline.setScale(scale * HEADLINE.popScale), scale, duration: HEADLINE.popMs, ease: 'Back.Out' })
  }

  private offerNews(): string {
    const { texts, player, offer } = this.arena
    const { holder, receiver } = offer
    const envy = offer.envyLevelOf(player)
    if (holder === player) return envy > 1 ? fill(texts.envied, { n: envy - 1 }) : texts.run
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
    const { height, radius } = PANEL_BUTTON
    const { width, step } = SKILL_BUTTON
    const name = skills.nameOf(key)
    const readyShare = skills.readyShare(name)
    const readyColor = name === 'sick' || name === 'move' ? BLUE : RED
    const left = SKILL_BUTTON.left + index * step
    const icon = this.skillIcons[index]
    if (!icon.visible || icon.texture.key !== skillKey(name)) place(icon, skillKey(name)).setOrigin(0).setVisible(true)
    shrinkToFit(this.skillTexts[index].setText(`${index + 1}  ${texts.skills[name]}`), width - SKILL_BUTTON.iconRoom - 14)
    this.panelBars.fillStyle(INK).fillRoundedRect(left, PANEL_TOP, width, height, radius)
    this.panelBars.fillStyle(readyShare === 1 ? readyColor : GREY)
    this.panelBars.fillRoundedRect(left + 4, PANEL_TOP + 4, Math.max(18, (width - 8) * readyShare), height - 8, 9)
  }

  private redrawOfferPointer() {
    const { offer } = this.arena
    const { onScreen, edge, isOutside } = this.locate(offer)
    // The offer over the head is under the header, but the holder is seen: the pointer must not cover the face.
    if (offer.holder && !this.locate(offer.holder).isOutside) edge.x += edge.x > VIEW.width / 2 ? -FACE_ROOM : FACE_ROOM
    this.offerPointer.setVisible(isOutside)
    this.offerPointerIcon.setVisible(isOutside)
    if (!isOutside) return
    this.offerPointerIcon.setPosition(edge.x, edge.y)
    this.turnPointer(this.offerPointer, edge, onScreen)
  }

  private redrawBenefitsPointer() {
    const { player, randomEvents } = this.arena
    const benefits = randomEvents.closestBenefits(player)
    const { onScreen, edge, isOutside } = this.locate(benefits ?? player)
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
