import type Phaser from 'phaser'
import type { TDirection } from '../art.ts'
import { place } from '../textures.ts'

export interface IMovement {
  time: number
  x: number
  feet: number
  velocityX: number
  direction: TDirection
  isGrounded: boolean
  isRunning: boolean
  sinceThrow: number
  untilThrow: number
}

export interface IFigureState extends IMovement {
  damageStage: number
  isFurious: boolean
  isBlinking: boolean
  /** Seconds since the burnout. */
  burntFor?: number
}

type TPart = Phaser.GameObjects.Image

export interface IFigure {
  readonly parts: Record<string, TPart>
  redraw(state: IFigureState): void
  hide(): void
}

export const drawPart = (part: TPart, key: string, scale: number) => {
  place(part, key)
  return part.setScale(part.scale * scale)
}

export interface IFigureOptions { scene: Phaser.Scene, lookId: string, depth: number }
