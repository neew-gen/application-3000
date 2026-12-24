import type Phaser from 'phaser'
import { fill } from '@/i18n/fill'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { ROUND, VIEW } from '../config.ts'
import { angleBetween, clamp, pointInDirection } from '../geometry.ts'
import { place } from '../textures.ts'
import { levelCost } from '../upgrades.ts'

const INK = 0x221c26
const RED = 0xe5303c
const YELLOW = 0xffd21f
const GREEN = 0x46b85c
const BLUE = 0x2b5fc4
const LIGHT_BLUE = 0x58b4e8
const GREY = 0x6d6472

const PANEL_TOP = 836
const PANEL_MIDDLE = 859
const PANEL_BUTTON = { width: 170, height: 46, radius: 12 }
const SKILL_KEYS = ['Q', 'E'] as const

export class Hud {
  private readonly arena: Arena
  private readonly healthBars: Phaser.GameObjects.Graphics
  private readonly panelBars: Phaser.GameObjects.Graphics
  private readonly playerArrow: Phaser.GameObjects.Image
  private readonly offerPointer: Phaser.GameObjects.Image
  private readonly offerPointerIcon: Phaser.GameObjects.Image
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
    this.scoreText = this.addText(890, 42, 20).setOrigin(0, 0.5)
    this.levelText = this.addText(530, PANEL_MIDDLE, 20).setOrigin(0.5)
    this.skillTexts = [710, 890].map(x => this.addText(x, PANEL_MIDDLE, 20).setOrigin(0.5))
    this.hintText = this.addText(800, 122, 30).setOrigin(0.5).setStroke('#221c26', 10)
    this.offerPointer = place(arena.add.image(0, 0, 'pointer'), 'pointer').setScrollFactor(0).setDepth(80)
    this.offerPointerIcon = place(arena.add.image(0, 0, 'offer'), 'offer').setScrollFactor(0).setDepth(81)
    this.addPauseButton()
  }

  updateTexts(secondsLeft: number) {
    const { texts, player, offer, rivalsBurnt, elapsedSeconds } = this.arena
    const isEnding = secondsLeft <= ROUND.sirenAt
    const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
    const applications = Math.min(3000, Math.floor(1 + elapsedSeconds ** 2 / 1.15))
    const endingHint = offer.isHeldBy(player) ? texts.keepIt : texts.finishThem
    this.clockText.setText(clock).setColor(isEnding ? '#ffd21f' : '#ffffff')
    this.counterText.setText(fill(texts.counter, { n: applications.toLocaleString(texts.locale) }))
    this.offerText.setText(this.offerNews())
    this.scoreText.setText(fill(texts.score, { held: (offer.secondsHeld.get(player.name) ?? 0).toFixed(1), wins: rivalsBurnt }))
    this.levelText.setText(fill(texts.level, { n: player.level }))
    this.hintText.setText(isEnding ? endingHint : '')
  }

  redraw() {
    this.redrawPlayerArrow()
    this.healthBars.clear()
    const actorsInFight = this.arena.everyone.filter(actor => !isBurntOut(actor))
    for (const actor of actorsInFight) this.drawHealth(actor)
    for (const actor of actorsInFight) this.drawShield(actor)
    this.panelBars.clear()
    this.drawExperience()
    SKILL_KEYS.forEach((key, i) => this.drawSkill(key, i))
    this.redrawOfferPointer()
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
    const width = isHr ? 98 : 48
    const left = actor.x - width / 2
    const top = actor.feet - (isHr ? 176 : 168)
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
    const { width, height, radius } = PANEL_BUTTON
    this.panelBars.fillStyle(INK).fillRect(0, VIEW.header, VIEW.width, 12)
    this.panelBars.fillRoundedRect(445, PANEL_TOP, width, height, radius)
    this.panelBars.fillStyle(YELLOW).fillRect(0, VIEW.header + 2, VIEW.width * experience / levelCost(level), 7)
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
    const { offer, cameras } = this.arena
    const onScreen = { x: offer.x - cameras.main.scrollX, y: offer.y - cameras.main.scrollY }
    const isOutside = onScreen.x < 0 || onScreen.x > VIEW.width || onScreen.y < VIEW.header || onScreen.y > VIEW.height
    this.offerPointer.setVisible(isOutside)
    this.offerPointerIcon.setVisible(isOutside)
    if (!isOutside) return
    const edge = { x: clamp(onScreen.x, 80, VIEW.width - 80), y: clamp(onScreen.y, VIEW.header + 70, VIEW.height - 110) }
    const angle = angleBetween(edge, onScreen)
    const arrow = pointInDirection(edge, angle, 40)
    this.offerPointerIcon.setPosition(edge.x, edge.y)
    this.offerPointer.setPosition(arrow.x, arrow.y).setRotation(angle)
  }
}
