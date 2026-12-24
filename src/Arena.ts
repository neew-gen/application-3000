import Phaser from 'phaser'
import { bubbleWidth } from './art.ts'
import { Actor, Applicant, Recruiter, type Zone } from './actors.ts'
import { AIM_HELP, APPLICANT, ATTACKERS, BOT_SKILL_EVERY, DIRECT, ENVY, FILTERS, HOLD_EXPERIENCE_EVERY, HR, HR_EXPERIENCE, HR_KEEPS_AWAY, IGNORE, NEWCOMER_LEVEL_EVERY, OFFER, PLATFORMS, PLAYER_BAIT, PLAYER_RAGE, RAGE, ROUND, SIGHT, SPAM, TASK, VIEW, WORLD } from './config.ts'
import { crowdSize, envy, isExchange, placings, type Result } from './rules.ts'
import type { RoundLog } from './recorder.ts'
import { babble, sounds, toggleSound } from './sound.ts'
import { HR_SCALE, bubbleKey, place } from './textures.ts'
import * as texts from './texts.ts'
import { HR_UPGRADES, UPGRADES, levelCost, offerUpgrades, playerCards, shoutOf, type Upgrade } from './upgrades.ts'

interface Point { x: number, y: number }
interface Shot { image: Phaser.GameObjects.Image, from: Actor, vx: number, vy: number, half: number, thick: number, damage: number, target?: Actor, until: number }
interface Burst { from: Applicant, left: number, next: number, aim: () => Point }
/** The player goes to whoever has the offer at the moment of the jump, so there is no `to`. */
interface Visit { from: Applicant, to?: Actor, at: number }
/** A form on its way down: the mark shows where, the rest of the moment is there to run away. */
interface Task { x: number, y: number, at: number, form: Phaser.GameObjects.Image, mark: Phaser.GameObjects.Ellipse }
type SkillName = 'spam' | 'direct' | 'sick' | 'move'
export type SkillKey = 'Q' | 'E'
const SKILL_TITLES: Record<SkillName, string> = { spam: 'Q  Нейронка', direct: 'E  В личку', sick: 'Q  Больничный', move: 'E  Релокация' }
export interface RoundEnd { results: Result[], winner: string, wins: number }

const { GetRandom: pick } = Phaser.Utils.Array
const between = ([from, to]: number[]) => from + Math.random() * (to - from)
const distance = (a: Point, b: Point) => Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y)
const isBurnt = (one: Actor) => one instanceof Applicant && one.burnt

export class Arena extends Phaser.Scene {
  /** Seconds since the round began. Every timer below is in the same seconds. */
  time_ = 0
  player!: Applicant
  hr!: Recruiter
  bots: Applicant[] = []
  holder?: Actor
  lastHolder = 'HR'
  held = new Map<string, number>()
  over = false
  paused = false
  /** How many rivals the player has sent to burn out. */
  wins = 0
  ready: Record<SkillName, number> = { spam: 0, direct: 0, sick: 0, move: 0 }
  /** Not empty while the game stands still and the player chooses. */
  choices: Upgrade[] = []
  private zones: Zone[] = []
  private shots: Shot[] = []
  private bursts: Burst[] = []
  private visits: Visit[] = []
  private tasks: Task[] = []
  private hrReady = { filters: 0, ignore: 0, task: 0 }
  private offer!: Zone
  private offerImage!: Phaser.GameObjects.Image
  private offerFreeAt = 0
  /** When the crowd goes mad next. */
  private rageAt = 0
  /** The one who finished the last holder: the offer flies to them. */
  private offerFor?: Actor
  private lastDropper?: Actor
  private arrow!: Phaser.GameObjects.Image
  private pointer!: Phaser.GameObjects.Image
  private pointerOffer!: Phaser.GameObjects.Image
  private bars!: Phaser.GameObjects.Graphics
  private skillBars!: Phaser.GameObjects.Graphics
  private speech = new Map<Actor, { image: Phaser.GameObjects.Image, until: number }>()
  private keys!: Record<string, Phaser.Input.Keyboard.Key>
  private clock!: Phaser.GameObjects.Text
  private counter!: Phaser.GameObjects.Text
  private status!: Phaser.GameObjects.Text
  private mine!: Phaser.GameObjects.Text
  private levelText!: Phaser.GameObjects.Text
  private hint!: Phaser.GameObjects.Text
  private skillTexts: Phaser.GameObjects.Text[] = []
  private lastSecond = 0
  /** A click can start and end between two frames, so it is remembered until the shot. */
  private tapped?: 'mouse' | 'key'
  private nextNumber = 2
  private events_: RoundLog['events'] = []

  constructor() { super('arena') }

  create() {
    this.time_ = 0
    this.bots = []
    this.zones = []
    this.shots = []
    this.bursts = []
    this.visits = []
    this.tasks = []
    this.hrReady = { filters: 0, ignore: 0, task: 0 }
    this.speech = new Map()
    this.held = new Map()
    this.over = false
    this.paused = false
    this.wins = 0
    this.choices = []
    this.offerFor = undefined
    this.ready = { spam: 0, direct: 0, sick: 0, move: 0 }
    this.rageAt = 0
    this.lastHolder = 'HR'
    this.nextNumber = 2
    this.lastDropper = undefined
    this.lastSecond = 0
    this.tapped = undefined
    this.events_ = []

    this.drawMap()
    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.ground, true, true, true, true)
    this.cameras.main.setBounds(0, -VIEW.header, WORLD.width, WORLD.height + VIEW.header)

    const floors = PLATFORMS.map(({ x, y, w }) => {
      const floor = this.add.zone(x + w / 2, y + 8, w, 16)
      this.physics.add.existing(floor, true)
      return floor
    })
    this.physics.add.collider(this.zones, floors, undefined, (moving, floor) => {
      const { body } = moving as Zone, actor = (moving as Zone).getData('actor') as Actor | undefined
      const top = ((floor as Zone).body as unknown as Phaser.Physics.Arcade.StaticBody).top
      return body.velocity.y >= 0 && body.prev.y + body.height <= top + 6 && this.time_ >= (actor?.dropUntil ?? 0)
    })

    this.hr = new Recruiter(this)
    this.player = new Applicant(this, 'Вы', 'you', 1960, 1200, true)
    this.zones.push(this.hr.box, this.player.box)
    this.cameras.main.startFollow(this.player.box, false, 0.12, 0.12)
    this.arrow = place(this.add.image(0, 0, 'arrow'), 'arrow').setDepth(40)
    this.bars = this.add.graphics().setDepth(39)
    this.offer = this.physics.add.existing(this.add.zone(2400, 800, 56, 40)) as Zone
    this.offer.body.setCollideWorldBounds(true).setBounce(0.55)
    this.zones.push(this.offer)
    this.offerImage = place(this.add.image(0, 0, 'offer'), 'offer').setDepth(36)
    this.drawPanel()
    this.give(this.hr)

    this.keys = this.input.keyboard!.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,F,ENTER,SPACE,Q,E') as typeof this.keys
    this.input.keyboard!.enableGlobalCapture()
    const down = () => this.keys.DOWN.isDown || this.keys.S.isDown
    const jump = () => { if (!down() && this.running && !this.player.burnt && this.player.jump()) sounds.jump() }
    for (const key of ['UP', 'W', 'SPACE']) this.keys[key].on('down', jump)
    // Down in the middle of a jump: people press it together with the space, and either may come first.
    const dive = () => { if (this.running && !this.player.burnt && this.player.box.body.velocity.y < 0) this.player.box.body.setVelocityY(0) }
    for (const key of ['DOWN', 'S']) this.keys[key].on('down', dive)
    this.keys.Q.on('down', () => this.useSkill('Q'))
    this.keys.E.on('down', () => this.useSkill('E'))
    this.input.keyboard!.on('keydown-M', toggleSound)
    this.input.keyboard!.on('keydown-ESC', () => this.paused ? this.resume() : this.pause())
    this.input.on('pointerdown', () => { this.tapped = 'mouse' })
    for (const key of ['F', 'ENTER']) this.keys[key].on('down', () => { this.tapped = 'key' })
    this.say(this.player, texts.HELLO, 2.2)
    this.events.on('postupdate', this.redraw, this)
    // The player looks elsewhere: another tab, another program, the address bar.
    const { BLUR, HIDDEN } = Phaser.Core.Events
    for (const lost of [BLUR, HIDDEN]) this.game.events.on(lost, this.pause, this)
    this.events.once('shutdown', () => {
      this.leave()
      this.events.off('postupdate', this.redraw, this)
      for (const lost of [BLUR, HIDDEN]) this.game.events.off(lost, this.pause, this)
    })
  }

  private drawMap() {
    const sections = ['Вакансии', 'Отклики', 'Карьера', 'Чаты', 'Резюме', 'Помощь'], font = { fontFamily: 'Arial, sans-serif', fontStyle: 'bold' }
    sections.forEach((title, i) => this.add.text(800 + (i % 3) * 1600, 480 + Math.floor(i / 3) * 900, title, { ...font, fontSize: 210, color: '#d3dae8' }).setOrigin(0.5))
    PLATFORMS.forEach(({ x, y }, i) => place(this.add.image(x, y, `card:${i}`), `card:${i}`))
    this.add.rectangle(WORLD.width / 2, WORLD.ground + 50, WORLD.width + 20, 100, 0x3a3444).setStrokeStyle(6, 0x221c26)
    this.add.text(40, WORLD.ground + 14, 'О сайте  ·  Помощь (её нет)  ·  Мы вам перезвоним  ·  Соискателям: терпения', { ...font, fontStyle: '', fontSize: 17, color: '#a9a3b5' }).setResolution(2)
  }

  /** Everything that stays on the screen while the camera runs. */
  private drawPanel() {
    const font = { fontFamily: 'Arial, sans-serif', fontStyle: 'bold', color: '#ffffff' }
    place(this.add.image(0, 0, 'header'), 'header').setScrollFactor(0).setDepth(90)
    const text = (x: number, y: number, fontSize: number, origin: number) => this.add.text(x, y, '', { ...font, fontSize }).setOrigin(origin, 0.5).setResolution(2).setScrollFactor(0).setDepth(92)
    this.clock = text(800, 40, 36, 0.5)
    this.counter = text(1560, 40, 30, 1)
    this.status = text(300, 42, 22, 0)
    this.mine = text(890, 42, 20, 0)
    this.skillBars = this.add.graphics().setScrollFactor(0).setDepth(91)
    this.levelText = text(530, 859, 20, 0.5)
    this.skillTexts = [text(710, 859, 20, 0.5), text(890, 859, 20, 0.5)]
    const pause = this.add.rectangle(1500, 859, 150, 46, 0x221c26).setRounded(12).setScrollFactor(0).setDepth(91).setInteractive({ useHandCursor: true })
    pause.on('pointerdown', () => this.pause())
    text(1500, 859, 20, 0.5).setText('Esc  Пауза')
    this.hint = text(800, 122, 30, 0.5).setStroke('#221c26', 10)
    this.pointer = place(this.add.image(0, 0, 'pointer'), 'pointer').setScrollFactor(0).setDepth(80)
    this.pointerOffer = place(this.add.image(0, 0, 'offer'), 'offer').setScrollFactor(0).setDepth(81)
  }

  update(_: number, delta: number) {
    if (!this.running) return
    const step = Math.min(delta, 50) / 1000
    this.time_ += step
    Actor.step = step
    this.cameras.main.setLerp(1 - 0.88 ** (step * 60))
    this.steerPlayer()
    this.steerHr()
    this.growCrowd()
    this.heal()
    this.enrageCrowd()
    for (const bot of this.bots) if (!bot.burnt) this.steerBot(bot)
    this.runSkills()
    this.moveShots(step)
    this.moveTasks()
    this.moveOffer(step)
    this.tickClock()
  }

  /** Pictures follow the bodies after physics has moved them, together with the camera. */
  private redraw() {
    for (const actor of this.everyone) actor.redraw(this.time_)
    this.arrow.setPosition(this.player.x, this.player.feet - 190 + Math.sin(this.time_ * 6) * 4).setVisible(!this.player.burnt && this.holder !== this.player && !this.speech.has(this.player))
    this.moveSpeech()
    this.drawBars()
    this.pointToOffer()
  }

  private note(what: string, details?: unknown) { this.events_.push([Math.round(this.time_ * 10) / 10, what, details]) }

  private sendLog(outcome: RoundLog['outcome'], winner?: string) {
    const { time_: seconds, wins, player: { level }, events_: events } = this
    this.game.events.emit('round-log', { outcome, winner, seconds, held: this.held.get(this.player.name) ?? 0, wins, level, events } satisfies RoundLog)
  }

  /** The round is abandoned: started again or closed with the page. The first seconds tell nothing. */
  leave() {
    if (!this.over && this.time_ > 3) this.sendLog('left')
    this.over = true
  }

  /** False while the time stands still: a pause, a choice of an upgrade, the end. */
  get running() { return !this.over && !this.paused && !this.choices.length }

  pause() {
    if (!this.running) return
    this.paused = true
    this.note('pause')
    this.stopTime()
    this.game.events.emit('paused')
  }

  resume() {
    if (!this.paused) return
    this.paused = false
    this.startTime()
    this.game.events.emit('resumed')
  }

  private stopTime() {
    this.physics.pause()
    this.tweens.pauseAll()
    // The windows are ordinary pages: Enter and space have to reach their buttons.
    this.input.keyboard!.disableGlobalCapture()
  }

  private startTime() {
    this.tapped = undefined
    // The keys were released while another window was open, the keyboard has to forget them.
    this.input.keyboard!.resetKeys()
    this.input.keyboard!.enableGlobalCapture()
    this.player.untouchableUntil = Math.max(this.player.untouchableUntil, this.time_ + 0.7)
    this.physics.resume()
    this.tweens.resumeAll()
  }

  get everyone(): Actor[] { return [this.hr, this.player, ...this.bots] }

  // ---------- people ----------

  private steerPlayer() {
    const { player, keys, time_ } = this
    player.furious = time_ < player.furiousUntil
    if (player.burnt) {
      if (time_ >= player.burntUntil) this.revive(player)
      return
    }
    player.run(Number(keys.RIGHT.isDown || keys.D.isDown) - Number(keys.LEFT.isDown || keys.A.isDown), time_)
    // While down is held the player falls through every card.
    if (keys.DOWN.isDown || keys.S.isDown) player.dropUntil = time_ + 0.25
    const mouse = this.input.activePointer.isDown || this.tapped === 'mouse'
    if ((mouse || this.tapped || keys.F.isDown || keys.ENTER.isDown) && time_ >= player.nextShot) {
      const to = this.playerAim(mouse)
      if (mouse) player.dir = to.x < player.x ? -1 : 1
      this.volley(player, to, APPLICANT.shotSpeed, texts.PITCHES)
      player.nextShot = time_ + APPLICANT.fireEvery * player.stats.fireEvery * (player.furious ? RAGE.fireEvery : 1)
      this.tapped = undefined
      sounds.shot()
    }
  }

  private mousePoint(): Point {
    const { x, y } = this.input.activePointer
    return this.cameras.main.getWorldPoint(x, y)
  }

  /** The rival closest to the mouse, if any is close enough. */
  private underMouse(): Actor | undefined {
    const mouse = this.mousePoint()
    return this.everyone.filter(one => one !== this.player && !isBurnt(one) && distance(one, mouse) < AIM_HELP && distance(one, this.player) < SIGHT)
      .sort((a, b) => distance(a, mouse) - distance(b, mouse))[0]
  }

  /** Where to throw: a little ahead of the chosen rival, or straight to the mouse. */
  private playerAim(mouse: boolean): Point {
    const { player } = this, prey = mouse ? this.underMouse() : this.nearestInFront()
    if (!prey) return mouse ? this.mousePoint() : { x: player.x + player.dir * 400, y: player.y }
    const { velocity } = prey.box.body, seconds = distance(player, prey) / APPLICANT.shotSpeed
    return { x: prey.x + velocity.x * seconds, y: prey.y + (prey.grounded ? 0 : velocity.y * seconds * 0.4) }
  }

  /** The keyboard has no aim: shoot at whoever is closest in front. */
  private nearestInFront(): Actor | undefined {
    const { player } = this
    const front = this.everyone.filter(one => one !== player && !isBurnt(one) && Math.sign(one.x - player.x) === player.dir && distance(one, player) < SIGHT)
    return front.sort((a, b) => distance(a, player) - distance(b, player))[0]
  }

  private steerHr() {
    const { hr, time_ } = this
    if (time_ < hr.stunnedUntil) return
    const near = this.everyone.filter(one => one !== hr && !isBurnt(one) && distance(one, hr) < SIGHT).sort((a, b) => distance(a, hr) - distance(b, hr))
    if (this.holder !== hr) {
      const { holder, offer } = this, side = holder && hr.x < holder.x ? -1 : 1
      if (holder) hr.goTo(Phaser.Math.Clamp(holder.x + side * HR_KEEPS_AWAY, 60, WORLD.width - 60), holder.y, time_)
      else hr.goTo(offer.x, offer.y, time_)
    }
    else if (time_ > 3) this.runAway(hr, near)
    this.useHrSkills()
    if (time_ >= Math.max(hr.nextShot, 2.5)) {
      const prey = near.includes(this.holder!) ? this.holder! : near[0]
      if (!prey) return
      this.volley(hr, prey, HR.shotSpeed, texts.REFUSALS)
      hr.dir = prey.x < hr.x ? -1 : 1
      hr.nextShot = time_ + (this.holder === hr ? HR.fireEvery : HR.angryFireEvery) * hr.stats.fireEvery
    }
  }

  /** With the offer the HR hides behind filters, then ignores everybody; without it gives the holder a test task. */
  private useHrSkills() {
    const { hr, holder, hrReady, time_ } = this, share = hr.health / hr.maxHealth
    if (holder !== hr) {
      if (!holder || time_ < hrReady.task || distance(holder, hr) > SIGHT) return
      hrReady.task = time_ + TASK.cooldown
      this.say(hr, texts.TASK, 1.2)
      const { x, feet } = holder
      this.tasks.push({ x, y: feet, at: time_ + TASK.warning, form: place(this.add.image(x, 0, 'form'), 'form').setDepth(37).setVisible(false), mark: this.add.ellipse(x, feet, TASK.reach * 2, 22, 0xe5303c, 0.55).setStrokeStyle(4, 0x221c26).setDepth(9) })
    }
    else if (share < IGNORE.health && time_ >= hrReady.ignore) {
      hrReady.ignore = time_ + IGNORE.cooldown
      this.relocate(hr, texts.IGNORE)
    }
    else if (share < FILTERS.health && time_ >= hrReady.filters) {
      hrReady.filters = time_ + FILTERS.cooldown
      hr.shieldUntil = time_ + FILTERS.seconds
      this.say(hr, texts.FILTERS, 1.4)
    }
  }

  private moveTasks() {
    const { time_ } = this
    this.tasks = this.tasks.filter(({ x, y, at, form, mark }) => {
      const left = Math.max(0, at - time_)
      form.setVisible(left < TASK.fall).setY(y - TASK.height * left / TASK.fall)
      if (left) return true
      for (const one of this.everyone) {
        if (one === this.hr || isBurnt(one) || time_ < one.untouchableUntil || time_ < one.shieldUntil || Math.abs(one.x - x) > TASK.reach || Math.abs(one.feet - y) > 110) continue
        this.hit({ from: this.hr, vx: one.x - x, damage: TASK.damage }, one)
      }
      mark.destroy()
      this.tweens.add({ targets: form, scaleY: 0, alpha: 0, delay: 250, duration: 200, onComplete: () => form.destroy() })
      return false
    })
  }

  /** Picks a card not far away with the most free space around it and heads there. */
  private runAway(actor: Actor, hunters: Actor[]) {
    if (this.time_ >= actor.nextThought) {
      const room = (spot: Point) => Math.min(900, ...hunters.map(one => distance(spot, one))) + Math.random() * 300
      const spots = PLATFORMS.map(({ x, y, w }) => ({ x: x + w * (0.25 + Math.random() * 0.5), y: y - 73 })).filter(spot => distance(spot, actor) > 250 && distance(spot, actor) < 1300)
      actor.goal = spots.sort((a, b) => room(b) - room(a))[0]
      actor.nextThought = this.time_ + between([1.8, 3.2])
    }
    actor.goTo(actor.goal.x, actor.goal.y, this.time_)
  }

  private growCrowd() {
    for (const bot of this.bots.filter(one => one.burnt && this.time_ >= one.burntUntil)) this.remove(bot)
    if (this.bots.length >= crowdSize(this.time_) - 1) return
    // Newcomers appear out of sight, except the very first ones, who come to the start.
    const spots = PLATFORMS.filter(({ x, y, w }) => distance({ x: x + w / 2, y }, this.player) > (this.time_ < 8 ? 600 : 950))
    const spot = this.time_ < 8 ? spots.sort((a, b) => distance(a, this.player) - distance(b, this.player))[Phaser.Math.Between(0, 5)] : pick(spots)
    const bot = new Applicant(this, `Кандидат №${this.nextNumber}`, String(this.nextNumber % texts.SHEETS.length), spot.x + spot.w * Math.random(), spot.y - 90, false)
    this.nextNumber += Phaser.Math.Between(5, 60)
    bot.nextShot = this.time_ + between([0.8, 2])
    bot.nextSkill = this.time_ + between(BOT_SKILL_EVERY) / 2
    // Whoever comes later has already burnt somebody out elsewhere.
    for (let i = Phaser.Math.Between(0, Math.floor(this.time_ / NEWCOMER_LEVEL_EVERY)); i > 0; i--) this.improveBot(bot)
    this.bots.push(bot)
    this.zones.push(bot.box)
    if (Math.random() < 0.35) this.say(bot, pick(texts.PITCHES), 1.2)
  }

  /** Whom to fight: the offer holder in sight, else the closest one who is not already attacked by enough bots. */
  private chooseTarget(bot: Applicant) {
    const attackers = new Map<Actor, number>()
    for (const one of this.bots) if (one !== bot && !one.burnt && one.target) attackers.set(one.target, (attackers.get(one.target) ?? 0) + 1)
    const limit = (one: Actor) => one !== this.holder ? ATTACKERS.usual : one === this.hr ? ATTACKERS.hr : one === this.player ? ATTACKERS.player : ATTACKERS.offerHolder
    const value = (one: Actor) => distance(one, bot) - (one === this.holder ? 700 : 0) - (one === this.player ? PLAYER_BAIT : 0)
    return this.everyone.filter(one => one !== bot && !isBurnt(one) && !(one === this.hr && this.holder !== this.hr) && distance(one, bot) < (one !== this.holder ? SIGHT : one === this.player ? Infinity : SIGHT * 1.6) && (attackers.get(one) ?? 0) < limit(one))
      .sort((a, b) => value(a) - value(b))[0]
  }

  /** While the player holds the offer the closest bots go mad now and then, some jump right behind the player. */
  private enrageCrowd() {
    const { player, time_ } = this
    if (this.holder !== player) this.rageAt = time_ + RAGE.after
    if (time_ < this.rageAt) return
    this.rageAt = time_ + between(RAGE.every)
    this.note('rage')
    const mad = this.bots.filter(bot => !bot.burnt).sort((a, b) => distance(a, player) - distance(b, player)).slice(0, RAGE.bots)
    mad.forEach((bot, i) => {
      bot.furiousUntil = time_ + RAGE.seconds
      bot.target = player
      if (i < RAGE.jumpers) this.visits.push({ from: bot, to: player, at: time_ + DIRECT.botWarning * (i + 1) })
      if (i < 3) this.say(bot, i ? pick(texts.RAGE) : texts.ALREADY_RED, 1.6)
    })
    if (mad.length) sounds.siren()
  }

  private steerBot(bot: Applicant) {
    const { time_ } = this
    bot.furious = time_ < bot.furiousUntil && this.holder === this.player
    if (this.holder === bot) this.runAway(bot, [this.hr, this.player])
    else {
      if (time_ >= bot.nextThought || (bot.target && isBurnt(bot.target))) {
        bot.target = bot.furious ? this.player : this.chooseTarget(bot)
        bot.offset = Phaser.Math.Between(180, 420) * (Math.random() < 0.5 ? -1 : 1)
        const spot = pick(PLATFORMS)
        if (!bot.target) bot.goal = { x: spot.x + spot.w / 2, y: spot.y - 73 }
        bot.nextThought = time_ + between(bot.target ? [0.8, 1.6] : [2, 4])
        if (bot.target && Math.random() < 0.3) bot.jump()
      }
      if (!this.holder && distance(bot, this.offer) < SIGHT) bot.goTo(this.offer.x, this.offer.y, time_)
      else if (bot.target) bot.goTo(Phaser.Math.Clamp(bot.target.x + bot.offset, 60, WORLD.width - 60), bot.target.y, time_)
      else bot.goTo(bot.goal.x, bot.goal.y, time_)
    }

    const prey = this.holder === bot ? this.chooseTarget(bot) : bot.target
    if (!prey || distance(prey, bot) > SIGHT || time_ < bot.nextShot) return
    if (time_ >= bot.nextSkill) {
      bot.nextSkill = time_ + between(BOT_SKILL_EVERY) * bot.stats.directCooldown / DIRECT.cooldown
      bot.nextShot = time_ + 1.2
      if (Math.random() < 0.5) this.spam(bot, () => prey, SPAM.botWarning)
      else this.writeDirect(bot, prey, DIRECT.botWarning)
      return
    }
    this.volley(bot, { x: prey.x + between([-50, 50]), y: prey.y + between([-50, 50]) }, APPLICANT.botShotSpeed, texts.PITCHES, prey)
    bot.dir = prey.x < bot.x ? -1 : 1
    bot.nextShot = time_ + between(APPLICANT.botFireEvery) * bot.stats.fireEvery * (bot.furious ? RAGE.fireEvery : 1)
  }

  private remove(bot: Applicant) {
    Phaser.Utils.Array.Remove(this.bots, bot)
    Phaser.Utils.Array.Remove(this.zones, bot.box)
    for (const one of this.bots) if (one.target === bot) one.target = undefined
    this.speech.get(bot)?.image.destroy()
    this.speech.delete(bot)
    bot.destroy()
  }

  private burn(one: Applicant, by: Actor) {
    if (one.isPlayer || by === this.player) this.note('burn', { who: one.name, by: by.name })
    if (this.holder === one) this.dropOffer(by)
    one.health = 0
    one.burnouts++
    one.target = undefined
    one.burntUntil = this.time_ + APPLICANT.respawn
    one.box.body.setVelocity(between([-160, 160]), -320).setDragX(200)
    if (one.isPlayer || Math.random() < 0.5) this.say(one, texts.BURNT, 1.4)
    if (by instanceof Applicant && !by.burnt) by.health = Math.min(by.maxHealth, by.health + APPLICANT.healedByWin)
    if (by === this.player) {
      this.wins++
      sounds.win()
    }
    this.gainExperience(by)
    if (one.isPlayer) {
      sounds.crumple()
      this.cameras.main.shake(200, 0.006)
    }
  }

  /** Back into the round not far from the offer: a minute is too short to walk across the map. */
  private revive(one: Applicant) {
    const spots = PLATFORMS.map(({ x, y, w }) => ({ x: x + w / 2, y: y - 90 })).filter(spot => distance(spot, this.offer) > 650 && distance(spot, this.offer) < 1300)
    const spot = pick(spots)
    one.health = one.maxHealth
    one.burntUntil = 0
    one.untouchableUntil = this.time_ + 1.5
    one.box.body.setDragX(0).reset(spot.x, spot.y)
    if (one.burnouts % PLAYER_RAGE.burnouts) return
    one.furiousUntil = this.time_ + PLAYER_RAGE.seconds
    this.say(one, texts.ALREADY_RED, 2)
  }

  // ---------- levels ----------

  private gainExperience(one: Actor, amount = one === this.hr ? HR_EXPERIENCE : 1) {
    if (!one.box.active) return
    one.experience += amount
    if (one.experience < levelCost(one.level)) return
    one.experience -= levelCost(one.level)
    if (one !== this.player) {
      const upgrade = this.improveBot(one)
      if (upgrade) this.say(one, shoutOf(upgrade), 1.6)
      return
    }
    one.level++
    this.choices = playerCards(one.taken, one.level)
    if (!this.choices.length) return
    this.note('cards', this.choices.map(({ id }) => id))
    this.stopTime()
    sounds.offer()
    this.game.events.emit('level-up', this.choices, one.level)
  }

  /** Bots and the HR do not think long: they take the first upgrade that comes. */
  private improveBot(one: Actor): Upgrade | undefined {
    const [upgrade] = offerUpgrades(one.taken, one === this.hr ? HR_UPGRADES : UPGRADES)
    if (upgrade) {
      one.improve(upgrade)
      one.level++
    }
    return upgrade
  }

  private heal() {
    for (const one of this.everyone) {
      if (isBurnt(one) || !Number.isFinite(one.stats.healEvery) || this.time_ < one.nextHeal) continue
      one.health = Math.min(one.maxHealth, one.health + 1)
      one.nextHeal = this.time_ + one.stats.healEvery
    }
  }

  choose(id: string) {
    const chosen = this.choices.find(one => one.id === id)
    if (!chosen) return
    this.player.improve(chosen)
    this.note('card', id)
    this.choices = []
    this.startTime()
    this.game.events.emit('level-chosen')
  }

  // ---------- skills ----------

  /** With the offer in hand both keys turn from attack to defence. */
  private skillOf(key: SkillKey): SkillName {
    const defence = this.holder === this.player
    return key === 'Q' ? defence ? 'sick' : 'spam' : defence ? 'move' : 'direct'
  }

  private cooldownOf(name: SkillName) {
    return { spam: SPAM.cooldown, direct: this.player.stats.directCooldown, sick: this.player.stats.sickCooldown, move: this.player.stats.moveCooldown }[name]
  }

  useSkill(key: SkillKey) {
    const { player, time_ } = this, name = this.skillOf(key)
    if (!this.running || player.burnt || time_ < this.ready[name]) return
    if (name === 'spam') this.spam(player, () => this.playerAim(Boolean(this.input.activePointer.x || this.input.activePointer.y)), 0)
    else if (name === 'sick') {
      player.shieldUntil = time_ + player.stats.sickSeconds
      this.say(player, texts.SICK_LEAVE, 1.4)
      sounds.win()
    }
    else if (name === 'move') this.relocate(player)
    else {
      // Behind whoever has the offer, at any distance. Nobody has it → the skill is not spent.
      if (!this.holder && !this.offerFor) return
      this.writeDirect(player, undefined, DIRECT.warning)
    }
    this.ready[name] = time_ + this.cooldownOf(name)
    this.note('skill', name)
  }

  /** To the card that is farthest from everybody. */
  private relocate(one: Actor, words = texts.RELOCATION) {
    const others = this.everyone.filter(other => other !== one && !isBurnt(other))
    const room = (spot: Point) => Math.min(...others.map(other => distance(spot, other)))
    const [spot] = PLATFORMS.map(({ x, y, w }) => ({ x: x + w / 2, y: y - 80 })).sort((a, b) => room(b) - room(a))
    this.puff(one.x, one.y)
    one.box.body.reset(spot.x, spot.y)
    this.puff(spot.x, spot.y)
    this.say(one, words, 1.4)
    if (one === this.player || distance(one, this.player) < SIGHT) sounds.teleport()
  }

  private spam(from: Applicant, aim: () => Point, warning: number) {
    this.say(from, texts.SPAM_WARNING, Math.max(warning, 0.6))
    this.bursts.push({ from, aim, left: from.stats.spamShots, next: this.time_ + warning })
  }

  private writeDirect(from: Applicant, to: Actor | undefined, warning: number) {
    this.say(from, texts.DIRECT_WARNING, warning)
    this.visits.push({ from, to, at: this.time_ + warning })
  }

  private runSkills() {
    const { time_ } = this
    this.bursts = this.bursts.filter(burst => {
      if (burst.from.burnt || !burst.from.box.active) return false
      if (time_ < burst.next) return true
      const { from } = burst, to = burst.aim(), angle = Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y) + between([-SPAM.spread, SPAM.spread])
      const target = from.isPlayer ? undefined : from.target ?? this.player
      this.shoot(from, { x: from.x + Math.cos(angle) * 500, y: from.y + Math.sin(angle) * 500 }, from.isPlayer ? APPLICANT.shotSpeed * 1.15 : APPLICANT.botShotSpeed * 1.2, pick(texts.SPAM), target)
      if (from.isPlayer) sounds.shot()
      burst.next = time_ + SPAM.every
      return --burst.left > 0
    })
    this.visits = this.visits.filter(({ from, to = this.holder ?? this.offerFor, at }) => {
      if (!to) {
        // The offer fell to the ground meanwhile: wait for the next owner, the skill is not wasted.
        if (time_ < at + 1.5 && !from.burnt) return true
        this.ready.direct = time_
        return false
      }
      if (from.burnt || from === to || isBurnt(to) || !from.box.active || !to.box.active) return false
      if (time_ < at) return true
      const x = Phaser.Math.Clamp(to.x - to.dir * DIRECT.behind, 50, WORLD.width - 50)
      this.puff(from.x, from.y)
      from.box.body.reset(x, to.y)
      this.puff(x, to.y)
      from.dir = to.x < x ? -1 : 1
      from.jumpsLeft = 1
      from.untouchableUntil = time_ + 0.3
      this.shoot(from, to, from.isPlayer ? APPLICANT.shotSpeed : APPLICANT.botShotSpeed, texts.DIRECT, from.isPlayer ? undefined : to)
      if (from.isPlayer || to === this.player) sounds.teleport()
      return false
    })
  }

  private puff(x: number, y: number) {
    for (let i = 0; i < 6; i++) {
      const cloud = this.add.circle(x, y, 16, 0xffffff).setStrokeStyle(4, 0x221c26).setDepth(33)
      this.tweens.add({ targets: cloud, x: x + between([-80, 80]), y: y + between([-90, 60]), scale: 0, duration: 380, onComplete: () => cloud.destroy() })
    }
  }

  // ---------- words that fly ----------

  /** One throw: a single word or a fan of them, if there are upgrades. */
  private volley(from: Actor, to: Point, speed: number, words: string[], target?: Actor) {
    const { extraShots } = from.stats, angle = Phaser.Math.Angle.Between(from.x, from.y - 20, to.x, to.y)
    for (let i = 0; i <= extraShots; i++) {
      const turn = angle + (i - extraShots / 2) * 0.16
      this.shoot(from, { x: from.x + Math.cos(turn) * 500, y: from.y - 20 + Math.sin(turn) * 500 }, speed, pick(words), target)
    }
  }

  private shoot(from: Actor, to: Point, speed: number, text: string, target?: Actor) {
    const angle = Phaser.Math.Angle.Between(from.x, from.y - 20, to.x, to.y), vx = Math.cos(angle) * speed
    const key = bubbleKey(text, vx < 0 ? 1 : -1), mine = from === this.player
    const image = place(this.add.image(from.x + Math.sign(vx) * 40, from.y - 20, key), key).setDepth(mine ? 34 : 30)
    const scale = image.scale * (from === this.hr ? 0.85 : mine ? 0.75 : 0.65) * from.stats.wordSize
    // Pale words belong to somebody else's duel and cannot hurt the player.
    if (target && target !== this.player) image.setAlpha(0.45)
    image.setScale(scale * 0.3)
    this.tweens.add({ targets: image, scale, duration: 160, ease: 'Back.Out' })
    this.shots.push({ image, from, vx, vy: Math.sin(angle) * speed, half: bubbleWidth(text) * scale, thick: 8 * from.stats.wordSize, damage: from.stats.damage, target, until: this.time_ + (mine ? 1.5 : 2.1) })
  }

  private moveShots(step: number) {
    const people = this.everyone
    this.shots = this.shots.filter(shot => {
      shot.image.x += shot.vx * step
      shot.image.y += shot.vy * step
      const { x, y } = shot.image
      const victim = people.find(one => one !== shot.from && (!shot.target || one === shot.target) && this.time_ >= one.untouchableUntil && !isBurnt(one)
        && Math.abs(one.x - x) < one.box.width / 2 + shot.half * 0.7 && Math.abs(one.y - y) < one.box.height / 2 + shot.thick)
      if (victim && this.time_ < victim.shieldUntil) {
        this.bounce(shot, victim)
        return true
      }
      if (victim) this.hit(shot, victim)
      const gone = Boolean(victim) || this.time_ > shot.until || y > WORLD.ground - 10
      if (gone) this.tweens.add({ targets: shot.image, scale: 0, angle: 30, duration: 120, onComplete: () => shot.image.destroy() })
      return !gone
    })
    this.collideShots()
  }

  /** Throw back at the right moment, and both words are gone. */
  private collideShots() {
    const spent = new Set<Shot>()
    this.shots.forEach((a, i) => {
      for (const b of this.shots.slice(i + 1)) {
        if (spent.has(a)) return
        if (spent.has(b) || !isExchange(a, b)) continue
        if (Math.abs(a.image.x - b.image.x) > (a.half + b.half) * 0.8 || Math.abs(a.image.y - b.image.y) > 14 + a.thick + b.thick) continue
        spent.add(a).add(b)
        this.clash((a.image.x + b.image.x) / 2, (a.image.y + b.image.y) / 2, a.from === this.player || b.from === this.player)
      }
    })
    if (!spent.size) return
    for (const { image } of spent) image.destroy()
    this.shots = this.shots.filter(shot => !spent.has(shot))
  }

  private clash(x: number, y: number, loud: boolean) {
    const flash = this.add.star(x, y, 8, 14, 34, 0xffd21f).setStrokeStyle(4, 0x221c26).setDepth(35)
    this.tweens.add({ targets: flash, scale: 1.7, alpha: 0, angle: 60, duration: 220, onComplete: () => flash.destroy() })
    if (loud) sounds.clash()
  }

  /** Return to sender: from now on the word belongs to the one it could not hurt. */
  private bounce(shot: Shot, by: Actor) {
    const speed = Math.hypot(shot.vx, shot.vy) * 1.4, angle = Phaser.Math.Angle.Between(by.x, by.y, shot.from.x, shot.from.y)
    shot.vx = Math.cos(angle) * speed
    shot.vy = Math.sin(angle) * speed
    shot.from = by
    shot.target = undefined
    shot.until = this.time_ + 1.5
    shot.image.setAlpha(1)
  }

  /** The HR started with the offer, nobody envies them. */
  private envyOf(one: Actor) { return one === this.holder && one !== this.hr ? Math.min(ENVY.max, envy(one.envied, ENVY.every)) : 1 }

  private hit(shot: Pick<Shot, 'from' | 'vx' | 'damage'>, victim: Actor) {
    const side = Math.sign(shot.vx) || 1
    if (shot.from === this.player || victim === this.player) sounds.hit()
    if (victim === this.hr && this.holder !== this.hr) {
      this.hr.knock(side, this.time_, 160)
      return
    }
    const damage = shot.damage + this.envyOf(victim) - 1
    victim.health -= damage
    if (victim === this.player) this.note('hit', { by: shot.from.name, damage, health: victim.health })
    if (victim === this.hr) {
      if (victim.health <= 0) this.enrage(shot.from)
      return
    }
    victim.knock(side, this.time_, shot.from === this.hr ? 320 : 150)
    // A short pause after a hit, so that a burst cannot take everything at once.
    if (victim === this.player) victim.untouchableUntil = this.time_ + 0.35
    if (victim.health <= 0) this.burn(victim as Applicant, shot.from)
  }

  private enrage(by?: Actor) {
    this.dropOffer(by)
    if (by) this.gainExperience(by)
    this.hr.stunnedUntil = this.time_ + 1.2
    this.hr.box.body.setVelocity(0, 0)
    this.say(this.hr, texts.ALREADY_RED, 2.2)
    if (distance(this.hr, this.player) < SIGHT) this.cameras.main.shake(350, 0.009)
  }

  // ---------- offer ----------

  private give(actor: Actor) {
    this.holder = actor
    this.offerFor = undefined
    this.lastHolder = actor.name
    this.note('offer', { to: actor.name })
    this.offer.body.enable = false
    this.hr.holds = actor === this.hr
    actor.nextThought = 0
    actor.target = undefined
    actor.health = actor.maxHealth
    actor.untouchableUntil = this.time_ + (actor === this.hr ? 0 : OFFER.safeAfterPickup)
    if (this.time_ > 0) {
      sounds.offer()
      this.say(actor, actor === this.hr ? texts.HR_BACK : texts.HIRED, 1.6)
    }
  }

  /** The offer flies to the one who finished the holder; with nobody to fly to, it falls. */
  private dropOffer(by?: Actor) {
    const from = this.holder
    if (!from) return
    this.holder = undefined
    this.hr.holds = false
    this.lastDropper = from
    this.note('lost', { from: from.name, by: by?.name })
    if (by && this.canReceive(by)) this.offerFor = by
    else this.letOfferFall(from.x, from.y - 100)
  }

  private canReceive(one: Actor) { return one.box.active && !isBurnt(one) }

  private letOfferFall(x: number, y: number) {
    this.offerFor = undefined
    this.offerFreeAt = this.time_ + OFFER.noPickupAfterDrop
    this.offer.body.enable = true
    this.offer.body.reset(x, Math.max(y, 40))
    this.offer.body.setVelocity(between([-380, 380]), -620)
  }

  private moveOffer(step: number) {
    const { holder, offer, hr } = this
    for (const one of this.everyone) one.envied = Math.max(0, one.envied + (one === holder ? step : -step))
    if (holder) {
      this.held.set(holder.name, (this.held.get(holder.name) ?? 0) + step)
      if (holder === hr) offer.setPosition(hr.x + 50 * HR_SCALE, hr.feet - 138 * HR_SCALE)
      else {
        offer.setPosition(holder.x, holder.feet - 200)
        this.gainExperience(holder, step / HOLD_EXPERIENCE_EVERY)
      }
    }
    else if (this.offerFor) {
      const to = this.offerFor, far = distance(offer, to), part = Math.min(1, OFFER.flight * step / Math.max(far, 1))
      if (!this.canReceive(to)) this.letOfferFall(offer.x, offer.y)
      else if (far < 50) this.give(to)
      else offer.setPosition(offer.x + (to.x - offer.x) * part, offer.y + (to.y - offer.y) * part)
    }
    else {
      if (offer.body.blocked.down || offer.body.touching.down) offer.body.setVelocityX(offer.body.velocity.x * 0.96 ** (step * 60))
      const ready = this.everyone.filter(one => !isBurnt(one) && this.time_ >= one.stunnedUntil
        && this.time_ >= this.offerFreeAt + (one === this.lastDropper ? 0.7 : 0)
        && Math.abs(one.x - offer.x) < 28 + one.box.width / 2 && Math.abs(one.y - offer.y) < 20 + one.box.height / 2)
      if (ready.length) this.give(pick(ready))
    }
    this.offerImage.setPosition(offer.x, offer.y).setRotation(holder ? 0.1 : this.offerFor ? this.time_ * 14 : Math.sin(this.time_ * 9) * 0.25)
  }

  /** An arrow at the edge of the screen while the offer is out of sight. */
  private pointToOffer() {
    const { scrollX, scrollY } = this.cameras.main, x = this.offer.x - scrollX, y = this.offer.y - scrollY
    const outside = x < 0 || x > VIEW.width || y < VIEW.header || y > VIEW.height
    this.pointer.setVisible(outside)
    this.pointerOffer.setVisible(outside)
    if (!outside) return
    const edgeX = Phaser.Math.Clamp(x, 80, VIEW.width - 80), edgeY = Phaser.Math.Clamp(y, VIEW.header + 70, VIEW.height - 110)
    const angle = Phaser.Math.Angle.Between(edgeX, edgeY, x, y)
    this.pointerOffer.setPosition(edgeX, edgeY)
    this.pointer.setPosition(edgeX + Math.cos(angle) * 40, edgeY + Math.sin(angle) * 40).setRotation(angle)
  }

  // ---------- words above heads, health, clock ----------

  private say(actor: Actor, text: string, seconds: number) {
    this.speech.get(actor)?.image.destroy()
    const key = bubbleKey(text, -1), angry = text === texts.ALREADY_RED || texts.RAGE.includes(text)
    const image = place(this.add.image(actor.x, 0, key), key).setDepth(38)
    image.setScale(image.scale * (text === texts.ALREADY_RED && actor === this.hr ? 1.7 : angry ? 1.1 : actor === this.player || actor === this.hr ? 1 : 0.8))
    this.speech.set(actor, { image, until: this.time_ + seconds })
    babble(text, { pitch: actor === this.hr ? 95 : actor.voice, angry, volume: angry ? 1 : 1 - distance(actor, this.player) / 1100 })
  }

  private moveSpeech() {
    for (const [actor, { image, until }] of this.speech) {
      if (this.time_ > until) {
        image.destroy()
        this.speech.delete(actor)
      }
      else {
        const half = image.displayWidth / 2
        image.setPosition(Phaser.Math.Clamp(actor.x + 40, half, WORLD.width - half), Math.max(actor.feet - (actor === this.holder ? 262 : 224), 30))
      }
    }
  }

  private drawBars() {
    const { bars, skillBars } = this
    bars.clear()
    for (const one of this.everyone) {
      if (isBurnt(one) || (one === this.hr && this.holder !== this.hr)) continue
      const width = one === this.hr ? 98 : 48, x = one.x - width / 2, y = one.feet - (one === this.hr ? 176 : 168), cell = width / one.maxHealth
      bars.fillStyle(0x221c26).fillRect(x - 3, y - 3, width + 5, 12)
      bars.fillStyle(one === this.hr ? 0xe5303c : one === this.player ? 0xffd21f : 0x46b85c)
      for (let i = 0; i < one.health; i++) bars.fillRect(x + i * cell, y, cell - Math.min(2, cell / 3), 6)
      // A dot for every level: many dots, better run.
      for (let i = 1; i < one.level; i++) {
        const dotX = one.x + (i - one.level / 2) * 13
        bars.fillStyle(0x221c26).fillCircle(dotX, y - 13, 7).fillStyle(0xffd21f).fillCircle(dotX, y - 13, 4)
      }
    }
    skillBars.clear()
    skillBars.fillStyle(0x221c26).fillRect(0, VIEW.header, VIEW.width, 12)
    skillBars.fillRoundedRect(445, 836, 170, 46, 12)
    skillBars.fillStyle(0xffd21f).fillRect(0, VIEW.header + 2, VIEW.width * this.player.experience / levelCost(this.player.level), 7)
    for (const one of this.everyone) {
      if (this.time_ >= one.shieldUntil || isBurnt(one)) continue
      const wobble = 104 + Math.sin(this.time_ * 18) * 4
      bars.fillStyle(0x58b4e8, 0.25).fillCircle(one.x, one.y - 4, wobble).lineStyle(6, 0x2b5fc4).strokeCircle(one.x, one.y - 4, wobble)
    }
    for (const [i, key] of (['Q', 'E'] as const).entries()) {
      const name = this.skillOf(key), x = 625 + i * 180, colour = name === 'sick' || name === 'move' ? 0x2b5fc4 : 0xe5303c
      const full = 1 - Phaser.Math.Clamp((this.ready[name] - this.time_) / this.cooldownOf(name), 0, 1)
      this.skillTexts[i].setText(SKILL_TITLES[name])
      skillBars.fillStyle(0x221c26).fillRoundedRect(x, 836, 170, 46, 12)
      skillBars.fillStyle(full === 1 ? colour : 0x6d6472).fillRoundedRect(x + 4, 840, Math.max(18, 162 * full), 38, 9)
    }
  }

  private tickClock() {
    const left = Math.max(0, Math.ceil(ROUND.seconds - this.time_))
    this.clock.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`).setColor(left <= ROUND.sirenAt ? '#ffd21f' : '#ffffff')
    this.counter.setText(`Откликов: ${Math.min(3000, Math.floor(1 + this.time_ ** 2 / 1.15)).toLocaleString('ru-RU')}`)
    this.status.setText(this.holder === this.player ? this.envyOf(this.player) > 1 ? `Вам завидуют: бьют ×${this.envyOf(this.player)}` : 'Оффер у вас! Бегите!' : `Оффер: ${this.holder?.name ?? (this.offerFor ? this.offerFor === this.player ? 'летит к вам!' : `перехватил ${this.offerFor.name}` : 'ничей, хватайте!')}`)
    this.mine.setText(`Держали: ${(this.held.get('Вы') ?? 0).toFixed(1)} с   Выгорело: ${this.wins}`)
    this.hint.setText(left > ROUND.sirenAt ? '' : this.holder === this.player ? 'Не отдавайте оффер!' : 'Добейте, у кого оффер!')
    this.levelText.setText(`Уровень ${this.player.level}`)
    if (left !== this.lastSecond && left <= ROUND.sirenAt && left > 0) sounds.siren()
    if (left !== this.lastSecond) {
      const { x, y, health, maxHealth, burnt } = this.player
      this.note('state', { x: Math.round(x), y: Math.round(y), health, maxHealth, burnt, holder: this.holder?.name, attackers: this.bots.filter(bot => bot.target === this.player && !bot.burnt).length, bots: this.bots.length })
    }
    this.lastSecond = left
    if (left === 0) this.finish()
  }

  private finish() {
    this.over = true
    this.input.keyboard!.disableGlobalCapture()
    this.physics.pause()
    // The offer is still in the air: it belongs to the one it flies to.
    const winner = (this.holder ?? this.offerFor)?.name ?? this.lastHolder
    for (const name of ['HR', 'Вы', winner]) if (!this.held.has(name)) this.held.set(name, 0)
    this.game.events.emit('round-end', { results: placings(this.held, winner), winner, wins: this.wins } satisfies RoundEnd)
    this.sendLog('finished', winner)
  }
}
