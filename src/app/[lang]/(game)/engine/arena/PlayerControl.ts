import type Phaser from 'phaser'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { APPLICANT, AUTO_AIM_DISTANCE, JUMP_FORGIVENESS, PLAYER_RAGE, RAGE } from '../config.ts'
import { byDistanceTo, distance, spotsAbovePlatforms, type IPoint } from '../geometry.ts'
import { randomElement } from '../random.ts'
import { sounds } from '../sound.ts'
import { MouseLead } from './MouseLead.ts'

const KEY_NAMES = 'LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,Q,E,ONE,TWO'

/** What the stick does on a phone, written by Joystick.tsx. */
export interface ITouch { side: -1 | 0 | 1, isDown: boolean }
const NO_TOUCH: ITouch = { side: 0, isDown: false }

export class PlayerControl {
  readonly keys: Record<string, Phaser.Input.Keyboard.Key>
  readonly mouse: MouseLead
  touch = NO_TOUCH
  private groundedUntil = 0
  private jumpWantedUntil = 0
  private readonly arena: Arena
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin

  constructor(arena: Arena) {
    this.arena = arena
    this.mouse = new MouseLead(arena)
    this.keyboard = arena.input.keyboard!
    this.keys = this.keyboard.addKeys(KEY_NAMES) as typeof this.keys
    this.keyboard.enableGlobalCapture()
    this.listenToKeys()
  }

  update() {
    const { player, elapsedSeconds } = this.arena
    this.mouse.redraw()
    player.isFurious = elapsedSeconds < player.furiousUntil
    if (player.isBurnt) {
      if (elapsedSeconds >= player.burntUntil) this.revive()
      return
    }
    const { LEFT, RIGHT, A, D } = this.keys
    const sideByKeys = Number(RIGHT.isDown || D.isDown) - Number(LEFT.isDown || A.isDown)
    player.run(this.touch.side || sideByKeys || this.mouse.side(), elapsedSeconds)
    if (this.isDownHeld) player.dropUntil = elapsedSeconds + 0.25
    // No longer than this frame: otherwise a fast fall goes through the card the pointer is at.
    else if (this.mouse.isBelow) player.dropUntil = Math.max(player.dropUntil, elapsedSeconds + 0.01)
    this.forgiveLateAndEarlyJumps()
    if (this.mouse.wantsUp) this.climb()
    if (elapsedSeconds >= player.nextShot) this.shoot()
  }

  get seesRival() { return !!this.closestRival() }

  /** The words choose the closest rival themselves, on a computer and on a phone. */
  aim(): IPoint {
    const { player } = this.arena
    const rival = this.closestRival()
    return rival ? this.aimAhead(rival) : { x: player.x + player.direction * 400, y: player.y }
  }

  jump() {
    if (!this.canMove || this.isDownHeld) return
    const { player, elapsedSeconds } = this.arena
    if (player.jump(player.isGrounded || elapsedSeconds < this.groundedUntil)) {
      this.groundedUntil = 0
      this.jumpWantedUntil = 0
      sounds.jump()
    }
    else this.jumpWantedUntil = elapsedSeconds + JUMP_FORGIVENESS
  }

  /** Down in the middle of a jump: people press it together with the space, and either may come first. */
  stopRising() {
    const { body } = this.arena.player.hitbox
    if (this.canMove && body.velocity.y < 0) body.setVelocityY(0)
  }

  captureKeyboard() {
    this.touch = NO_TOUCH
    // The keys were released while another window was open, the keyboard has to forget them.
    this.keyboard.resetKeys()
    this.keyboard.enableGlobalCapture()
  }

  /** The windows are ordinary pages: Enter and space have to reach their buttons. */
  releaseKeyboard() { this.keyboard.disableGlobalCapture() }

  private get isDownHeld() { return this.touch.isDown || this.keys.DOWN.isDown || this.keys.S.isDown }
  private get canMove() { return this.arena.isRunning && !this.arena.player.isBurnt }

  /** The second jump waits for the top of the first one. */
  private climb() {
    const { player } = this.arena
    const isAtTop = player.hitbox.body.velocity.y >= 0 && player.jumpsLeft > 0
    if (player.isGrounded || isAtTop) this.jump()
  }

  private forgiveLateAndEarlyJumps() {
    const { player, elapsedSeconds } = this.arena
    if (!player.isGrounded) return
    player.jumpsLeft = player.stats.airJumps
    this.groundedUntil = elapsedSeconds + JUMP_FORGIVENESS
    if (elapsedSeconds < this.jumpWantedUntil) this.jump()
  }

  private listenToKeys() {
    const { arena, keys } = this
    for (const name of ['UP', 'W', 'SPACE']) keys[name].on('down', () => this.jump())
    for (const name of ['DOWN', 'S']) keys[name].on('down', () => this.stopRising())
    for (const name of ['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'D', 'W', 'S']) keys[name].on('down', () => this.mouse.giveWayToKeys())
    for (const name of ['Q', 'ONE']) keys[name].on('down', () => arena.skills.use('Q'))
    for (const name of ['E', 'TWO']) keys[name].on('down', () => arena.skills.use('E'))
  }

  /** The words fly by themselves while there is somebody to throw them at. */
  private shoot() {
    const { player, shots, texts, elapsedSeconds } = this.arena
    if (!this.seesRival) return
    const to = this.aim()
    player.direction = to.x < player.x ? -1 : 1
    shots.throwVolley({ from: player, to, speed: APPLICANT.shotSpeed }, texts.pitches)
    player.nextShot = elapsedSeconds + APPLICANT.fireEvery * player.stats.fireEvery * (player.isFurious ? RAGE.fireEvery : 1)
    sounds.shot()
  }

  private aimAhead(rival: Actor): IPoint {
    const { velocity } = rival.hitbox.body
    const flightSeconds = distance(this.arena.player, rival) / APPLICANT.shotSpeed
    const verticalShift = rival.isGrounded ? 0 : velocity.y * flightSeconds * 0.4
    return { x: rival.x + velocity.x * flightSeconds, y: rival.y + verticalShift }
  }

  private closestRival(): Actor | undefined { return this.rivalsAround().sort(byDistanceTo(this.arena.player))[0] }

  private rivalsAround() {
    const { everyone, player, hr, offer } = this.arena
    return everyone.filter(actor => actor !== player && !isBurntOut(actor) && (actor !== hr || offer.isHeldBy(hr)))
      .filter(actor => distance(actor, player) < AUTO_AIM_DISTANCE)
  }

  private revive() {
    const { player, offer, speech, texts, elapsedSeconds } = this.arena
    const spots = spotsAbovePlatforms(90).filter(spot => distance(spot, offer) > 650 && distance(spot, offer) < 1300)
    const { x, y } = randomElement(spots)
    player.health = player.maxHealth
    player.burntUntil = 0
    player.untouchableUntil = elapsedSeconds + 1.5
    player.hitbox.body.setDragX(0).reset(x, y)
    if (player.burnouts % PLAYER_RAGE.burnouts !== 0) return
    player.furiousUntil = elapsedSeconds + PLAYER_RAGE.seconds
    speech.say(player, texts.alreadyRed, 2)
  }
}
