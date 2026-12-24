import type Phaser from 'phaser'
import { isBurntOut, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { AIM_ASSIST_DISTANCE, APPLICANT, PLAYER_RAGE, RAGE, SIGHT_DISTANCE } from '../config.ts'
import { byDistanceTo, distance, spotsAbovePlatforms, type IPoint } from '../geometry.ts'
import { randomElement } from '../random.ts'
import { sounds, toggleSound } from '../sound.ts'

const KEY_NAMES = 'LEFT,RIGHT,UP,DOWN,A,D,W,S,F,ENTER,SPACE,Q,E'

export class PlayerControl {
  readonly keys: Record<string, Phaser.Input.Keyboard.Key>
  private readonly arena: Arena
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin
  /** A click can start and end between two frames, so it is remembered until the shot. */
  private pendingShot?: 'mouse' | 'key'

  constructor(arena: Arena) {
    this.arena = arena
    this.keyboard = arena.input.keyboard!
    this.keys = this.keyboard.addKeys(KEY_NAMES) as typeof this.keys
    this.keyboard.enableGlobalCapture()
    this.listenToKeys()
  }

  update() {
    const { player, elapsedSeconds } = this.arena
    player.isFurious = elapsedSeconds < player.furiousUntil
    if (player.isBurnt) {
      if (elapsedSeconds >= player.burntUntil) this.revive()
      return
    }
    const { LEFT, RIGHT, A, D } = this.keys
    player.run(Number(RIGHT.isDown || D.isDown) - Number(LEFT.isDown || A.isDown), elapsedSeconds)
    if (this.isDownHeld) player.dropUntil = elapsedSeconds + 0.25
    if (this.wantsToShoot && elapsedSeconds >= player.nextShot) this.shoot()
  }

  aim(): IPoint {
    const { x, y } = this.arena.input.activePointer
    const hasMouseMoved = Boolean(x || y)
    return hasMouseMoved ? this.aimWithMouse() : this.aimInFront()
  }

  captureKeyboard() {
    this.pendingShot = undefined
    // The keys were released while another window was open, the keyboard has to forget them.
    this.keyboard.resetKeys()
    this.keyboard.enableGlobalCapture()
  }

  /** The windows are ordinary pages: Enter and space have to reach their buttons. */
  releaseKeyboard() { this.keyboard.disableGlobalCapture() }

  private get isDownHeld() { return this.keys.DOWN.isDown || this.keys.S.isDown }
  private get isShootingWithMouse() { return this.arena.input.activePointer.isDown || this.pendingShot === 'mouse' }
  private get wantsToShoot() {
    return this.isShootingWithMouse || Boolean(this.pendingShot) || this.keys.F.isDown || this.keys.ENTER.isDown
  }

  private get canMove() { return this.arena.isRunning && !this.arena.player.isBurnt }

  private listenToKeys() {
    const { arena, keys, keyboard } = this
    for (const name of ['UP', 'W', 'SPACE']) keys[name].on('down', () => this.jump())
    for (const name of ['DOWN', 'S']) keys[name].on('down', () => this.stopRising())
    for (const name of ['F', 'ENTER']) keys[name].on('down', () => this.rememberShot('key'))
    arena.input.on('pointerdown', () => this.rememberShot('mouse'))
    keys.Q.on('down', () => arena.skills.use('Q'))
    keys.E.on('down', () => arena.skills.use('E'))
    keyboard.on('keydown-M', toggleSound)
    keyboard.on('keydown-ESC', () => arena.isPaused ? arena.resume() : arena.pause())
  }

  private rememberShot(source: 'mouse' | 'key') { this.pendingShot = source }

  private jump() {
    if (this.canMove && !this.isDownHeld && this.arena.player.jump()) sounds.jump()
  }

  /** Down in the middle of a jump: people press it together with the space, and either may come first. */
  private stopRising() {
    const { body } = this.arena.player.hitbox
    if (this.canMove && body.velocity.y < 0) body.setVelocityY(0)
  }

  private shoot() {
    const { player, shots, texts, elapsedSeconds } = this.arena
    const to = this.isShootingWithMouse ? this.aimWithMouse() : this.aimInFront()
    if (this.isShootingWithMouse) player.direction = to.x < player.x ? -1 : 1
    shots.throwVolley({ from: player, to, speed: APPLICANT.shotSpeed }, texts.pitches)
    player.nextShot = elapsedSeconds + APPLICANT.fireEvery * player.stats.fireEvery * (player.isFurious ? RAGE.fireEvery : 1)
    this.pendingShot = undefined
    sounds.shot()
  }

  private aimWithMouse(): IPoint {
    const { x, y } = this.arena.input.activePointer
    const mouse = this.arena.cameras.main.getWorldPoint(x, y)
    const [rival] = this.visibleRivals()
      .filter(actor => distance(actor, mouse) < AIM_ASSIST_DISTANCE)
      .sort(byDistanceTo(mouse))
    return rival ? this.aimAhead(rival) : mouse
  }

  private aimInFront(): IPoint {
    const { player } = this.arena
    const [rival] = this.visibleRivals()
      .filter(({ x }) => Math.sign(x - player.x) === player.direction)
      .sort(byDistanceTo(player))
    return rival ? this.aimAhead(rival) : { x: player.x + player.direction * 400, y: player.y }
  }

  private aimAhead(rival: Actor): IPoint {
    const { velocity } = rival.hitbox.body
    const flightSeconds = distance(this.arena.player, rival) / APPLICANT.shotSpeed
    const verticalShift = rival.isGrounded ? 0 : velocity.y * flightSeconds * 0.4
    return { x: rival.x + velocity.x * flightSeconds, y: rival.y + verticalShift }
  }

  private visibleRivals() {
    const { everyone, player } = this.arena
    return everyone.filter(actor => actor !== player && !isBurntOut(actor) && distance(actor, player) < SIGHT_DISTANCE)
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
