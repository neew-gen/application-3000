import Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import { Actor, Applicant, Recruiter, type TPhysicsZone } from './actors.ts'
import { Bots } from './arena/Bots.ts'
import { HrBehaviour } from './arena/HrBehaviour.ts'
import { Hud } from './arena/Hud.ts'
import { Levels } from './arena/Levels.ts'
import { Offer } from './arena/Offer.ts'
import { PlayerControl } from './arena/PlayerControl.ts'
import { Shots } from './arena/Shots.ts'
import { Skills } from './arena/Skills.ts'
import { Speech } from './arena/Speech.ts'
import { PLATFORMS, ROUND, VIEW, WORLD } from './config.ts'
import type { IRoundLog } from './recorder.ts'
import { placings, type IRoundResult } from './rules.ts'
import { sounds } from './sound.ts'
import { place } from './textures.ts'

export interface IRoundEnd { results: IRoundResult[], winner: string, winnerIs: 'player' | 'hr' | 'bot', rivalsBurnt: number }

const { BLUR, HIDDEN } = Phaser.Core.Events
const LONGEST_FRAME_MS = 50
const SHORTEST_LOGGED_ROUND = 3

export class Arena extends Phaser.Scene {
  readonly texts: TGameTexts
  elapsedSeconds = 0
  rivalsBurnt = 0
  isOver = false
  isPaused = false
  player!: Applicant
  hr!: Recruiter
  bots!: Bots
  hrBehaviour!: HrBehaviour
  hud!: Hud
  levels!: Levels
  offer!: Offer
  playerControl!: PlayerControl
  shots!: Shots
  skills!: Skills
  speech!: Speech
  physicsZones: TPhysicsZone[] = []
  private loggedSecondsLeft?: number
  private logEvents: IRoundLog['events'] = []

  constructor(texts: TGameTexts) {
    super('arena')
    this.texts = texts
  }

  create() {
    this.elapsedSeconds = 0
    this.rivalsBurnt = 0
    this.isOver = false
    this.isPaused = false
    this.physicsZones = []
    this.loggedSecondsLeft = undefined
    this.logEvents = []

    this.drawMap()
    this.addFloors()
    this.hr = new Recruiter(this)
    this.player = new Applicant({ scene: this, name: this.texts.you, sheetId: 'you', x: 1960, y: 1200, isPlayer: true })
    this.physicsZones.push(this.hr.hitbox, this.player.hitbox)
    this.cameras.main.setBounds(0, -VIEW.header, WORLD.width, WORLD.height + VIEW.header)
    this.cameras.main.startFollow(this.player.hitbox, false, 0.12, 0.12)

    this.speech = new Speech(this)
    this.levels = new Levels(this)
    this.shots = new Shots(this)
    this.skills = new Skills(this)
    this.bots = new Bots(this)
    this.hrBehaviour = new HrBehaviour(this)
    this.playerControl = new PlayerControl(this)
    this.offer = new Offer(this)
    this.hud = new Hud(this)

    this.offer.giveTo(this.hr)
    this.speech.say(this.player, this.texts.hello, 2.2)
    this.listenToGame()
  }

  update(_: number, frameMs: number) {
    if (!this.isRunning) return
    const frameSeconds = Math.min(frameMs, LONGEST_FRAME_MS) / 1000
    this.elapsedSeconds += frameSeconds
    Actor.frameSeconds = frameSeconds
    this.cameras.main.setLerp(1 - 0.88 ** (frameSeconds * 60))

    this.playerControl.update()
    this.hrBehaviour.update()
    this.bots.update()
    this.levels.healEveryone()
    this.skills.update()
    this.shots.update(frameSeconds)
    this.hrBehaviour.dropTestTasks()
    this.offer.update(frameSeconds)
    this.updateClock()
  }

  get isRunning() { return !this.isOver && !this.isPaused && !this.levels.choices.length }
  get everyone(): Actor[] { return [this.hr, this.player, ...this.bots.list] }

  pause() {
    if (!this.isRunning) return
    this.isPaused = true
    this.log('pause')
    this.stopTime()
    this.game.events.emit('paused')
  }

  resume() {
    if (!this.isPaused) return
    this.isPaused = false
    this.startTime()
    this.game.events.emit('resumed')
  }

  leave() {
    if (!this.isOver && this.elapsedSeconds > SHORTEST_LOGGED_ROUND) this.sendLog('left')
    this.isOver = true
  }

  stopTime() {
    this.physics.pause()
    this.tweens.pauseAll()
    this.playerControl.releaseKeyboard()
  }

  startTime() {
    this.playerControl.captureKeyboard()
    this.player.untouchableUntil = Math.max(this.player.untouchableUntil, this.elapsedSeconds + 0.7)
    this.physics.resume()
    this.tweens.resumeAll()
  }

  log(what: string, details?: unknown) {
    this.logEvents.push([Math.round(this.elapsedSeconds * 10) / 10, what, details])
  }

  private listenToGame() {
    this.events.on('postupdate', this.redraw, this)
    for (const focusLost of [BLUR, HIDDEN]) this.game.events.on(focusLost, this.pause, this)
    this.events.once('shutdown', () => {
      this.leave()
      this.events.off('postupdate', this.redraw, this)
      for (const focusLost of [BLUR, HIDDEN]) this.game.events.off(focusLost, this.pause, this)
    })
  }

  private redraw() {
    for (const actor of this.everyone) actor.redraw(this.elapsedSeconds)
    this.speech.redraw()
    this.hud.redraw()
  }

  private drawMap() {
    const { sections, footer } = this.texts
    const fontFamily = 'Arial, sans-serif'
    sections.forEach((title, i) => {
      const x = 800 + (i % 3) * 1600
      const y = 480 + Math.floor(i / 3) * 900
      this.add.text(x, y, title, { fontFamily, fontStyle: 'bold', fontSize: 210, color: '#d3dae8' }).setOrigin(0.5)
    })
    PLATFORMS.forEach(({ x, y }, i) => place(this.add.image(x, y, `card:${i}`), `card:${i}`))
    this.add.rectangle(WORLD.width / 2, WORLD.ground + 50, WORLD.width + 20, 100, 0x3a3444).setStrokeStyle(6, 0x221c26)
    this.add.text(40, WORLD.ground + 14, footer, { fontFamily, fontSize: 17, color: '#a9a3b5' }).setResolution(2)
  }

  private addFloors() {
    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.ground, true, true, true, true)
    const floors = PLATFORMS.map(({ x, y, width }) => {
      const floor = this.add.zone(x + width / 2, y + 8, width, 16)
      this.physics.add.existing(floor, true)
      return floor
    })
    this.physics.add.collider(this.physicsZones, floors, undefined, (zone, floor) => {
      const { body } = zone as TPhysicsZone
      const actor = (zone as TPhysicsZone).getData('actor') as Actor | undefined
      const floorTop = (floor as TPhysicsZone).body.top
      const wasAbove = body.prev.y + body.height <= floorTop + 6
      return body.velocity.y >= 0 && wasAbove && this.elapsedSeconds >= (actor?.dropUntil ?? 0)
    })
  }

  private updateClock() {
    const secondsLeft = Math.max(0, Math.ceil(ROUND.seconds - this.elapsedSeconds))
    this.hud.updateTexts(secondsLeft)
    if (secondsLeft === this.loggedSecondsLeft) return
    this.loggedSecondsLeft = secondsLeft
    this.logState()
    if (secondsLeft === 0) this.finish()
    else if (secondsLeft <= ROUND.sirenAt) sounds.siren()
  }

  private logState() {
    const { x, y, health, maxHealth, isBurnt } = this.player
    this.log('state', {
      x: Math.round(x),
      y: Math.round(y),
      health,
      maxHealth,
      isBurnt,
      holder: this.offer.holder?.name,
      attackers: this.bots.list.filter(bot => bot.target === this.player && !bot.isBurnt).length,
      bots: this.bots.list.length,
    })
  }

  private finish() {
    this.isOver = true
    this.playerControl.releaseKeyboard()
    this.physics.pause()
    const { holder, receiver, lastHolderName, secondsHeld } = this.offer
    const winner = (holder ?? receiver)?.name ?? lastHolderName
    for (const name of [this.hr.name, this.player.name, winner]) secondsHeld.set(name, secondsHeld.get(name) ?? 0)
    const round: IRoundEnd = {
      results: placings(secondsHeld, winner),
      winner,
      winnerIs: this.kindOf(winner),
      rivalsBurnt: this.rivalsBurnt,
    }
    this.game.events.emit('round-end', round)
    this.sendLog('finished', winner)
  }

  private kindOf(name: string): IRoundEnd['winnerIs'] {
    if (name === this.hr.name) return 'hr'
    return name === this.player.name ? 'player' : 'bot'
  }

  private sendLog(outcome: IRoundLog['outcome'], winner?: string) {
    const log: IRoundLog = {
      outcome,
      winner,
      seconds: this.elapsedSeconds,
      held: this.offer.secondsHeld.get(this.player.name) ?? 0,
      rivalsBurnt: this.rivalsBurnt,
      level: this.player.level,
      events: this.logEvents,
    }
    this.game.events.emit('round-log', log)
  }
}
