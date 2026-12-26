import { Applicant, type Actor } from '../actors.ts'
import type { Arena } from '../Arena.ts'
import { bubbleWidth } from '../art.ts'
import { thrownBy, turnInFlight } from '../characters/contenders/thrown.ts'
import { refusalKey } from '../characters/hr.ts'
import type { IPoint } from '../geometry.ts'
import { bubbleKey } from '../textures.ts'

const WORD_HALF_HEIGHT = 8

interface IWord { from: Actor, text: string, velocityX: number }
interface IShotLook { key: string, half: IPoint, scale: number, turnAt?: (seconds: number) => number }

const wordScale = ({ hr, player }: Arena, from: Actor) => {
  if (from === hr) return 0.85
  return from === player ? 0.75 : 0.65
}

/** A contender throws things of its own whatever it wanted to say. */
export const shotLook = (arena: Arena, { from, text, velocityX }: IWord): IShotLook => {
  const { texts, elapsedSeconds } = arena
  if (from instanceof Applicant && from.contender) {
    const { contender } = from
    const turnAt = (seconds: number) => turnInFlight(contender, seconds - elapsedSeconds, Math.sign(velocityX))
    return { ...thrownBy(contender, texts), scale: 1, turnAt }
  }
  const key = texts.refusals.includes(text) ? refusalKey(text) : bubbleKey(text, velocityX < 0 ? 1 : -1)
  return { key, half: { x: bubbleWidth(text) / 2, y: WORD_HALF_HEIGHT }, scale: wordScale(arena, from) }
}
