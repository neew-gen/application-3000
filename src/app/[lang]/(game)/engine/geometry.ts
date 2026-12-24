import { PLATFORMS } from './config.ts'

export interface IPoint { x: number, y: number }

export const distance = (a: IPoint, b: IPoint) => Math.hypot(a.x - b.x, a.y - b.y)
export const byDistanceTo = (point: IPoint) => (a: IPoint, b: IPoint) => distance(a, point) - distance(b, point)
export const angleBetween = (from: IPoint, to: IPoint) => Math.atan2(to.y - from.y, to.x - from.x)
export const pointInDirection = ({ x, y }: IPoint, angle: number, length: number): IPoint => ({
  x: x + Math.cos(angle) * length,
  y: y + Math.sin(angle) * length,
})
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export const spotsAbovePlatforms = (height: number): IPoint[] =>
  PLATFORMS.map(({ x, y, width }) => ({ x: x + width / 2, y: y - height }))
