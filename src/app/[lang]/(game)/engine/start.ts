import Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import { Arena, type IRoundEnd } from './Arena.ts'
import type { ICharacteristic } from './characteristics.ts'
import { GRAVITY, VIEW, type TRoundLength } from './config.ts'
import { clamp } from './geometry.ts'
import { isPhone, listenToTurns } from '../phone.ts'
import type { ITouch } from './arena/PlayerControl.ts'
import type { TSkillKey, TSkillName } from './arena/Skills.ts'
import { keepKeysInGame } from './keepKeysInGame.ts'
import { listenToMouse } from './listenToMouse.ts'
import { MenuBackground } from './MenuBackground.ts'
import type { IRoundLog } from './recorder.ts'
import { moan, unlockSound } from './sound.ts'
import { makeTextures } from './textures.ts'
import type { IUpgrade, TUpgradeId } from './upgrades.ts'

export type TGameEvent =
  | { type: 'ready', touch?: ITouchControls }
  | { type: 'broken' }
  | { type: 'started' }
  | { type: 'level-up', level?: number, choices: TUpgradeId[], taken: TUpgradeId[] }
  | { type: 'level-chosen', id: TUpgradeId }
  | { type: 'paused', taken: TUpgradeId[], characteristics: ICharacteristic[] }
  | { type: 'resumed' }
  | { type: 'ended', round: IRoundEnd }
  | { type: 'logged', log: IRoundLog }

export interface IGameControls {
  allowSound: () => void
  play: (options: { botNicknames: string[], roundSeconds: TRoundLength, difficulty: number }) => void
  resume: () => void
  showMenuBackground: () => void
  choose: (id: TUpgradeId) => void
  destroy: () => void
}

export interface ITouchControls {
  change: (touch: Partial<ITouch>) => void
  jump: () => void
  stopRising: () => void
  pause: () => void
  useSkill: (key: TSkillKey) => void
  skillState: (key: TSkillKey) => { name: TSkillName, readyShare: number }
}

/** A phone is wider than a monitor: the picture gets lower, fills the screen and everything in it gets bigger. */
const LOWEST_PHONE_VIEW = 640
const phoneViewHeight = ({ clientWidth, clientHeight }: HTMLElement) => {
  const sides = [clientWidth, clientHeight]
  return clamp(Math.round(VIEW.width * Math.min(...sides) / Math.max(...sides)), LOWEST_PHONE_VIEW, VIEW.height)
}

/** The player is still clicking at rivals when the cards appear, so the first moment does not count. */
const CARDS_DELAY_MS = 450

class LoadingScene extends Phaser.Scene {
  private readonly loadGame: (textures: Phaser.Textures.TextureManager) => Promise<void>

  constructor(load: (textures: Phaser.Textures.TextureManager) => Promise<void>) {
    super('loading')
    this.loadGame = load
  }

  create() { void this.loadGame(this.textures) }
}

export const startGame = (container: HTMLElement, texts: TGameTexts, onEvent: (event: TGameEvent) => void): IGameControls => {
  const abortController = new AbortController()
  const { signal } = abortController
  const isOnPhone = isPhone()
  let cardsReadyAt = 0

  const getArena = () => game.scene.getScene('arena') as Arena
  const isInRound = () => game.scene.isActive('arena') && !getArena().isOver
  const choose = (id: TUpgradeId) => {
    if (performance.now() >= cardsReadyAt) getArena().levels.choose(id)
  }

  const touch: ITouchControls = {
    change: touch => {
      const { playerControl } = getArena()
      playerControl.touch = { ...playerControl.touch, ...touch }
    },
    jump: () => getArena().playerControl.jump(),
    stopRising: () => getArena().playerControl.stopRising(),
    pause: () => getArena().pause(),
    useSkill: key => getArena().skills.use(key),
    skillState: key => {
      const { skills } = getArena()
      const name = skills.nameOf(key)
      return { name, readyShare: skills.readyShare(name) }
    },
  }

  const loadGame = async (textures: Phaser.Textures.TextureManager) => {
    try {
      await makeTextures(textures, texts, isOnPhone)
    }
    catch (error) {
      if (signal.aborted) return
      onEvent({ type: 'broken' })
      throw error
    }
    if (signal.aborted) return
    // Phaser ignores what is already prevented, so these listeners have to come after its own: called when Phaser is ready.
    keepKeysInGame({ getArena, isInRound, choose, signal })
    if (!isOnPhone) listenToMouse({ container, getArena, isInRound, signal })
    showMenuBackground()
    onEvent({ type: 'ready', touch: isOnPhone ? touch : undefined })
  }

  /** The menu may lose the edges of the picture, the fight may not. */
  const setScaleMode = (mode: Phaser.Scale.ScaleModeType) => {
    game.scale.scaleMode = mode
    game.scale.displaySize.setAspectMode(mode)
    game.scale.refresh()
  }
  const showMenuBackground = () => {
    game.scene.stop('arena')
    setScaleMode(Phaser.Scale.ENVELOP)
    game.scene.start('menu-background')
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: VIEW.width,
    height: isOnPhone ? phoneViewHeight(container) : VIEW.height,
    // Fingers press the buttons of the page over the picture, the picture itself must not take them for a mouse.
    input: { mouse: !isOnPhone, touch: false },
    backgroundColor: '#dfe4ee',
    banner: false,
    // Only the edges of whole pictures get smoother, and on a phone it doubles the work of the video chip.
    render: { antialiasGL: !isOnPhone },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    // Physics goes with the screen: at 60 steps on a 120 Hz screen the runner trembles against the camera and looks blurred.
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, fixedStep: false } },
    scene: [new LoadingScene(loadGame), new MenuBackground(texts), new Arena(texts, isOnPhone)],
  })

  if (process.env.NODE_ENV === 'development') {
    void import('./autoplay.ts').then(({ makeAutoplay }) => {
      if (!signal.aborted) Object.assign(window, { game, autoplay: makeAutoplay(game) })
    })
  }

  if (isOnPhone) {
    listenToTurns(isUpright => {
      if (isUpright && isInRound()) getArena().pause()
    }, signal)
    // The browser hides and shows its bars. Not the window: on a turn an iPhone may tell its old size and never correct it.
    const sizeObserver = new ResizeObserver(() => game.scale.setGameSize(VIEW.width, phoneViewHeight(container)))
    sizeObserver.observe(container)
    signal.addEventListener('abort', () => sizeObserver.disconnect())
  }

  game.events.on('round-log', (log: IRoundLog) => onEvent({ type: 'logged', log }))
  game.events.on('paused', (taken: TUpgradeId[], characteristics: ICharacteristic[]) => onEvent({ type: 'paused', taken, characteristics }))
  game.events.on('resumed', () => onEvent({ type: 'resumed' }))
  game.events.on('level-up', (choices: IUpgrade[], taken: TUpgradeId[], level?: number) => {
    cardsReadyAt = performance.now() + CARDS_DELAY_MS
    onEvent({ type: 'level-up', level, taken, choices: choices.map(({ id }) => id) })
  })
  game.events.on('level-chosen', (id: TUpgradeId) => onEvent({ type: 'level-chosen', id }))
  game.events.on('round-end', (round: IRoundEnd) => {
    onEvent({ type: 'ended', round })
    moan({ who: 'hr', speed: 0.9 })
  })

  return {
    allowSound: unlockSound,
    play: options => {
      unlockSound()
      game.scene.stop('menu-background')
      game.scene.stop('arena')
      setScaleMode(Phaser.Scale.FIT)
      Object.assign(getArena(), options)
      game.scene.start('arena')
      onEvent({ type: 'started' })
    },
    resume: () => getArena().resume(),
    showMenuBackground,
    choose,
    destroy: () => {
      if (isInRound()) getArena().leave()
      abortController.abort()
      game.destroy(true)
    },
  }
}
