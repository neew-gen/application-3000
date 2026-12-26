import type { Arena } from './Arena.ts'
import { toggleSound } from './sound.ts'
import type { TUpgradeId } from './upgrades.ts'

/** In a hot fight Cmd, Alt or Tab get pressed by accident, and the browser goes back, opens a search, saves the page. */
const GAME_KEYS = /^(Arrow(Left|Right|Up|Down)|Key[ADWSQE]|Space|Enter|Tab)$/
const CARD_KEYS = /^(Digit|Numpad)[123]$/
const RIGHT_MOUSE_BUTTON = 2

interface IOptions {
  getArena: () => Arena
  isInRound: () => boolean
  choose: (id: TUpgradeId) => void
  signal: AbortSignal
}

export const keepKeysInGame = ({ getArena, isInRound, choose, signal }: IOptions) => {
  window.addEventListener('keydown', event => {
    if (isInRound() && getArena().isRunning && GAME_KEYS.test(event.code)) event.preventDefault()
  }, { signal })

  window.addEventListener('keydown', ({ code }) => {
    if (!isInRound() || !CARD_KEYS.test(code)) return
    const cardNumber = Number(code.slice(-1))
    const card = getArena().levels.choices[cardNumber - 1]
    if (card) choose(card.id)
  }, { signal })

  // The windows have hotkeys too: whoever takes the key first marks it, so that Escape does not close the pause and open it again.
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat) return
    if (event.code === 'KeyM' && !(event.target instanceof HTMLInputElement)) toggleSound()
    if (!isInRound()) return
    if (event.code === 'Escape' && getArena().isRunning) {
      event.preventDefault()
      getArena().pause()
    }
  }, { signal })

  // The side buttons of a mouse mean "back" and "forward".
  window.addEventListener('mouseup', event => {
    if (event.button > RIGHT_MOUSE_BUTTON && isInRound()) event.preventDefault()
  }, { signal })

  window.addEventListener('beforeunload', event => {
    if (isInRound()) event.preventDefault()
  }, { signal })

  window.addEventListener('pagehide', () => {
    if (isInRound()) getArena().leave()
  }, { signal })
}
