import Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import { Arena, type IRoundEnd } from './Arena.ts'
import { GRAVITY, VIEW } from './config.ts'
import { keepKeysInGame } from './keepKeysInGame.ts'
import { sendRound, type IRoundLog } from './recorder.ts'
import { babble, unlockSound } from './sound.ts'
import { makeTextures } from './textures.ts'
import type { IUpgrade, TUpgradeId } from './upgrades.ts'

export type TGameEvent =
  | { type: 'ready' }
  | { type: 'broken' }
  | { type: 'started' }
  | { type: 'level-up', level: number, choices: TUpgradeId[] }
  | { type: 'level-chosen' }
  | { type: 'paused' }
  | { type: 'resumed' }
  | { type: 'ended', round: IRoundEnd }

export interface IGameControls {
  play: () => void
  resume: () => void
  choose: (id: TUpgradeId) => void
  destroy: () => void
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
  let cardsReadyAt = 0

  const getArena = () => game.scene.getScene('arena') as Arena
  const isInRound = () => game.scene.isActive('arena') && !getArena().isOver
  const choose = (id: TUpgradeId) => {
    if (performance.now() >= cardsReadyAt) getArena().levels.choose(id)
  }

  const loadGame = async (textures: Phaser.Textures.TextureManager) => {
    try {
      await makeTextures(textures, texts)
    }
    catch (error) {
      if (signal.aborted) return
      onEvent({ type: 'broken' })
      throw error
    }
    if (signal.aborted) return
    // Phaser ignores what is already prevented, so these listeners have to come after its own: called when Phaser is ready.
    keepKeysInGame({ getArena, isInRound, choose, signal })
    onEvent({ type: 'ready' })
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: VIEW.width,
    height: VIEW.height,
    backgroundColor: '#dfe4ee',
    banner: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    // Physics goes with the screen: at 60 steps on a 120 Hz screen the runner trembles against the camera and looks blurred.
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, fixedStep: false } },
    scene: [new LoadingScene(loadGame), new Arena(texts)],
  })

  if (process.env.NODE_ENV === 'development') {
    void import('./autoplay.ts').then(({ makeAutoplay }) => {
      if (!signal.aborted) Object.assign(window, { game, autoplay: makeAutoplay(game) })
    })
  }

  game.events.on('round-log', (log: IRoundLog) => sendRound(log))
  game.events.on('paused', () => onEvent({ type: 'paused' }))
  game.events.on('resumed', () => onEvent({ type: 'resumed' }))
  game.events.on('level-up', (choices: IUpgrade[], level: number) => {
    cardsReadyAt = performance.now() + CARDS_DELAY_MS
    onEvent({ type: 'level-up', level, choices: choices.map(({ id }) => id) })
  })
  game.events.on('level-chosen', () => onEvent({ type: 'level-chosen' }))
  game.events.on('round-end', (round: IRoundEnd) => {
    onEvent({ type: 'ended', round })
    babble(round.winnerIs === 'hr' ? texts.hrKeptIt : texts.hrLostIt, { pitch: 95 })
  })

  return {
    play: () => {
      unlockSound()
      game.scene.stop('arena')
      game.scene.start('arena')
      onEvent({ type: 'started' })
    },
    resume: () => getArena().resume(),
    choose,
    destroy: () => {
      if (isInRound()) getArena().leave()
      abortController.abort()
      game.destroy(true)
    },
  }
}
