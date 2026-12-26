import type Phaser from 'phaser'
import { fill } from '@/i18n/fill'
import type { Arena } from '../Arena.ts'
import { HEADER_BOXES } from '../config.ts'
import { placings } from '../rules.ts'

const { left, width } = HEADER_BOXES.race
const ROWS = { own: 27, rival: 53 }
const NAME = { left: left + 16, width: 128 }
const BAR = { left: left + 156, width: 184, height: 14, color: 0x4a4553 }
const SECONDS_RIGHT = left + width - 14
/** Until somebody has held the offer this long, the bars stay short. */
const SHORTEST_RACE = 10

const TEXT_STYLE = { fontFamily: 'Arial, sans-serif', fontStyle: 'bold', color: '#ffffff', fontSize: 22 }

/** The round is a race for seconds: the player against whoever is ahead of the others. */
export class Race {
  private readonly arena: Arena
  private readonly bars: Phaser.GameObjects.Graphics
  private readonly own: Phaser.GameObjects.Text[]
  private readonly rival: Phaser.GameObjects.Text[]

  constructor(arena: Arena) {
    this.arena = arena
    this.bars = arena.add.graphics().setScrollFactor(0).setDepth(91)
    this.own = this.addRow(ROWS.own)
    this.rival = this.addRow(ROWS.rival)
  }

  update() {
    const { texts, player, hr, offer } = this.arena
    const [leader] = placings(offer.secondsHeld).filter(({ name }) => name !== player.name)
    const own = offer.secondsHeld.get(player.name) ?? 0
    const rival = leader?.seconds ?? 0
    const fullBar = Math.max(SHORTEST_RACE, own, rival)
    this.setRow(this.own, texts.you, own)
    this.setRow(this.rival, leader?.name ?? hr.name, rival)
    this.bars.clear()
    this.drawBar(ROWS.own, own / fullBar, 0xffd21f)
    this.drawBar(ROWS.rival, rival / fullBar, 0xffffff)
  }

  private addRow(y: number) {
    const addText = (x: number) => this.arena.add.text(x, y, '', TEXT_STYLE).setResolution(2).setScrollFactor(0).setDepth(92)
    return [addText(NAME.left).setOrigin(0, 0.5), addText(SECONDS_RIGHT).setOrigin(1, 0.5)]
  }

  private setRow([nameText, secondsText]: Phaser.GameObjects.Text[], name: string, seconds: number) {
    nameText.setText(name)
    nameText.setScale(Math.min(1, NAME.width / nameText.width))
    secondsText.setText(fill(this.arena.texts.score, { n: seconds.toFixed(1) }))
  }

  private drawBar(y: number, share: number, color: number) {
    const { height } = BAR
    const top = y - height / 2
    this.bars.fillStyle(BAR.color).fillRoundedRect(BAR.left, top, BAR.width, height, height / 2)
    if (share > 0) this.bars.fillStyle(color).fillRoundedRect(BAR.left, top, Math.max(height, BAR.width * share), height, height / 2)
  }
}
