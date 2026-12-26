import type { Arena } from './Arena.ts'
import { VIEW } from './config.ts'

interface IOptions { container: HTMLElement, getArena: () => Arena, isInRound: () => boolean, signal: AbortSignal }

/** The whole window, not the picture alone: the pointer easily leaves it in a fight. */
export const listenToMouse = ({ container, getArena, isInRound, signal }: IOptions) => {
  window.addEventListener('mousemove', ({ clientX, clientY }) => {
    if (!isInRound()) return
    const { playerControl, game } = getArena()
    const { left, top, width } = game.canvas.getBoundingClientRect()
    const scale = VIEW.width / width
    playerControl.mouse.moveTo({ x: (clientX - left) * scale, y: (clientY - top) * scale })
  }, { signal })
  // The game hears the click first, so the one on the pause button finds the fight already stopped.
  container.addEventListener('mousedown', ({ button }) => {
    if (button === 0 && isInRound()) getArena().playerControl.jump()
  }, { signal })
  container.addEventListener('contextmenu', event => {
    if (isInRound()) event.preventDefault()
  }, { signal })
}
