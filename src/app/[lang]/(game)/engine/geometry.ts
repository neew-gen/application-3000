import { PLATFORMS } from './config.ts'

export interface IPoint { x: number, y: number }

export const distance = (a: IPoint, b: IPoint) => Math.hypot(a.x - b.x, a.y - b.y)
export const byDistanceTo = (point: IPoint) => (a: IPoint, b: IPoint) => distance(a, point) - distance(b, point)
export const angleBetween = (from: IPoint, to: IPoint) => Math.atan2(to.y - from.y, to.x - from.x)
export const pointInDirection = ({ x, y }: IPoint, angle: number, length: number): IPoint => ({
  x: x + Math.cos(angle) * length,
  y: y + Math.sin(angle) * length,
})
interface ISides { left: number, right: number, top: number, bottom: number }
export const isNear = ({ left, right, top, bottom }: ISides, { x, y }: IPoint, margin: number) =>
  x > left - margin && x < right + margin && y > top - margin && y < bottom + margin
/** From one number at share 0 to another at share 1. */
export const mix = (from: number, to: number, share: number) => from + (to - from) * share
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The first places in the list that are all far from each other. Fewer only when that many do not fit. */
export const pickFarApart = (places: IPoint[], count: number, apart: number): IPoint[] => {
  let best: IPoint[] = []
  if (!count) return best
  for (const chosen of places) {
    const others = pickFarApart(places.filter(place => distance(place, chosen) > apart), count - 1, apart)
    if (others.length >= best.length) best = [chosen, ...others]
    if (best.length === count) break
  }
  return best
}

export const spotsAbovePlatforms = (height: number): IPoint[] =>
  PLATFORMS.map(({ x, y, width }) => ({ x: x + width / 2, y: y - height }))
