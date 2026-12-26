import type { TDirection } from '../../art.ts'
import type { IPoint } from '../../geometry.ts'
import type { IToss } from '../motion.ts'
import type { ILegwear } from '../parts.ts'

export const CONTENDER_IDS = ['nephew', 'careerist', 'vibeCoder', 'goldenChild'] as const
export type TContender = typeof CONTENDER_IDS[number]

/** A face that moves by itself, turn goes from 0 to 1. */
export interface IFaceLoop { frames: number, seconds: number, draw: (turn: number) => string }

export interface IContender {
  skin: string
  sleeve: string
  legwear: ILegwear
  /** The head without a face. */
  scalp: string
  face: IFaceLoop
  blink?: string
  dyingFace: IFaceLoop
  /** Over the bandage. */
  dyingTears?: (turn: number) => string
  torso: (direction: TDirection) => string
  keepsake: string
}

/** The hand that holds something all the time, drawn from the shoulder. */
interface IHolding { hand: IPoint, side: 1 | -1, thing: (isDying: boolean) => string, isOverHead?: boolean, swing?: number }
interface IHeld { svg: string, x: number, y: number, angle: number }

export interface IThrower extends IContender {
  armWidth: number
  cuff?: number
  holding: IHolding
  toss: IToss
  held: IHeld
  lean: { rest: number, ahead: number }
}
