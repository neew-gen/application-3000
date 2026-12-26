import Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import { Actor, Applicant, Recruiter, type TPhysicsZone } from './actors.ts'
import { Bots } from './arena/Bots.ts'
import { Decoy } from './arena/Decoy.ts'
import { HrBehaviour } from './arena/HrBehaviour.ts'
import { Hud } from './arena/Hud.ts'
import { Levels } from './arena/Levels.ts'
import { Offer } from './arena/Offer.ts'
import { openRound, type TOpening } from './arena/openRound.ts'
import { PlayerControl } from './arena/PlayerControl.ts'
import { RandomEvents } from './arena/RandomEvents.ts'
import { Ram } from './arena/Ram.ts'
import { Shots } from './arena/Shots.ts'
import { Skills } from './arena/Skills.ts'
import { Speech } from './arena/Speech.ts'
import { characteristicsOf } from './characteristics.ts'
import { PLATFORMS, ROUND_LENGTHS, SIREN_AT, THUMB_ROOM, VIEW, WORLD, type TRoundLength } from './config.ts'
import { isNear, type IPoint } from './geometry.ts'
import { addFloors, drawMap, type ICard } from './map.ts'
import type { IRoundLog } from './recorder.ts'
import { placings, type IRoundResult } from './rules.ts'
import { sounds } from './sound.ts'

export interface IRoundEnd { results: IRoundResult[], winner: string, winnerIs: 'player' | 'hr' | 'bot', rivalsBurnt: number, level: number }

const { BLUR, HIDDEN } = Phaser.Core.Events
const LONGEST_FRAME_MS = 50
const SHORTEST_LOGGED_ROUND = 3
/** The biggest figure with its name and health fits into it, and so does a step of the camera. */
const SCREEN_MARGIN = 300

export class Arena extends Phaser.Scene {
  readonly texts: TGameTexts
  readonly isOnPhone: boolean
  elapsedSeconds = 0
  /** By everybody, only the HR does not apply. */
  applicationsThrown = 0
  rivalsBurnt = 0
  botNicknames: string[] = []
  roundSeconds: TRoundLength = ROUND_LENGTHS[0]
  isOver = false
  isPaused = false
  /** From 0 to 1. */
  difficulty = 0
  /** Random when it is not set. */
  opening?: TOpening
  player!: Applicant
  hr!: Recruiter
  bots!: Bots
  decoy!: Decoy
  hrBehaviour!: HrBehaviour
  hud!: Hud
  levels!: Levels
  offer!: Offer
  playerControl!: PlayerControl
  ram!: Ram
  randomEvents!: RandomEvents
  shots!: Shots
  skills!: Skills
  speech!: Speech
  physicsZones: TPhysicsZone[] = []
  cards: ICard[] = []
  private loggedSecondsLeft?: number
  private logEvents: IRoundLog['events'] = []

  constructor(texts: TGameTexts, isOnPhone: boolean) {
    super('arena')
    this.texts = texts
    this.isOnPhone = isOnPhone
  }

  create() {
    this.elapsedSeconds = 0
    this.applicationsThrown = 0
    this.rivalsBurnt = 0
    this.isOver = false
    this.isPaused = false
    this.physicsZones = []
    this.loggedSecondsLeft = undefined
    this.logEvents = []

    const images = drawMap(this, this.texts)
    const floors = addFloors(this, this.physicsZones, () => this.elapsedSeconds)
    this.cards = PLATFORMS.map((platform, i) => ({ ...platform, image: images[i], floor: floors[i] }))
    this.hr = new Recruiter(this)
    this.player = new Applicant({ scene: this, name: this.texts.you, lookId: 'you', x: 1960, y: 1200, isPlayer: true })
    this.physicsZones.push(this.hr.hitbox, this.player.hitbox)
    const { side, bottom } = this.isOnPhone ? THUMB_ROOM : { side: 0, bottom: 0 }
    this.cameras.main.setBounds(-side, -VIEW.header, WORLD.width + side * 2, WORLD.height + VIEW.header + bottom)
    this.cameras.main.startFollow(this.player.hitbox, false, 0.12, 0.12)

    this.speech = new Speech(this)
    this.levels = new Levels(this)
    this.shots = new Shots(this)
    this.skills = new Skills(this)
    this.bots = new Bots(this)
    this.decoy = new Decoy(this)
    this.hrBehaviour = new HrBehaviour(this)
    this.playerControl = new PlayerControl(this)
    this.offer = new Offer(this)
    this.ram = new Ram(this)
    this.randomEvents = new RandomEvents(this)
    this.hud = new Hud(this)

    openRound(this, this.opening)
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
    this.randomEvents.update()
    this.levels.healEveryone()
    this.skills.update()
    this.ram.update()
    this.shots.update(frameSeconds)
    this.hrBehaviour.dropTestTasks()
    this.offer.update(frameSeconds)
    this.updateClock()
  }

  get isRunning() { return !this.isOver && !this.isPaused && !this.levels.choices.length }
  get everyone(): Actor[] { return [this.hr, this.player, ...this.bots.list] }

  isNearScreen(point: IPoint) { return isNear(this.cameras.main.worldView, point, SCREEN_MARGIN) }

  pause() {
    if (!this.isRunning) return
    this.isPaused = true
    this.log('pause')
    this.stopTime()
    const { takenUpgrades, stats, health } = this.player
    this.game.events.emit('paused', [...takenUpgrades.keys()], characteristicsOf(stats, health))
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
    const { actor: decoy } = this.decoy
    for (const actor of decoy ? [...this.everyone, decoy] : this.everyone) {
      if (this.isNearScreen(actor)) actor.redraw(this.elapsedSeconds)
      else actor.hide()
    }
    this.speech.redraw()
    this.hud.redraw()
  }

  private updateClock() {
    const secondsLeft = Math.max(0, Math.ceil(this.roundSeconds - this.elapsedSeconds))
    this.hud.updateTexts(secondsLeft)
    if (secondsLeft === this.loggedSecondsLeft) return
    this.loggedSecondsLeft = secondsLeft
    this.logState()
    if (secondsLeft === 0) this.finish()
    else if (secondsLeft <= SIREN_AT) sounds.siren()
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
    const { secondsHeld } = this.offer
    for (const name of [this.hr.name, this.player.name]) secondsHeld.set(name, secondsHeld.get(name) ?? 0)
    const results = placings(secondsHeld)
    const winner = results[0].name
    const winnerIs = this.kindOf(winner)
    const round: IRoundEnd = {
      results,
      winner,
      winnerIs,
      rivalsBurnt: this.rivalsBurnt,
      level: this.player.level,
    }
    this.game.events.emit('round-end', round)
    this.sendLog('finished', { winner, winnerIs })
  }

  private kindOf(name: string): IRoundEnd['winnerIs'] {
    if (name === this.hr.name) return 'hr'
    return name === this.player.name ? 'player' : 'bot'
  }

  private sendLog(outcome: IRoundLog['outcome'], result?: Pick<IRoundLog, 'winner' | 'winnerIs'>) {
    const log: IRoundLog = {
      outcome,
      ...result,
      seconds: this.elapsedSeconds,
      held: this.offer.secondsHeld.get(this.player.name) ?? 0,
      rivalsBurnt: this.rivalsBurnt,
      level: this.player.level,
      difficulty: this.difficulty,
      events: this.logEvents,
    }
    this.game.events.emit('round-log', log)
  }
}
