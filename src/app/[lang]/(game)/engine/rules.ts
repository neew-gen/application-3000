import type { TDamageStage } from './art.ts'
import { CROWD_BY_SECOND } from './config.ts'

export const crowdSize = (second: number): number => {
  const nextIndex = CROWD_BY_SECOND.findIndex(([pointSecond]) => pointSecond > second)
  if (nextIndex === -1) return CROWD_BY_SECOND[CROWD_BY_SECOND.length - 1][1]
  const [previousSecond, previousSize] = CROWD_BY_SECOND[Math.max(0, nextIndex - 1)]
  const [nextSecond, nextSize] = CROWD_BY_SECOND[nextIndex]
  return Math.floor(previousSize + (nextSize - previousSize) * (second - previousSecond) / (nextSecond - previousSecond))
}

export const damageStage = (healthPercent: number): TDamageStage => {
  if (healthPercent > 66) return 0
  return healthPercent > 33 ? 1 : 2
}

export const redness = (healthPercent: number): number => Math.min(4, Math.max(0, Math.floor((100 - healthPercent) / 20)))

/** A chance given per 1/60 of a second, turned into the chance for a frame of any length: bots are the same on every screen. */
export const chancePerFrame = (chance: number, frameSeconds: number): number => 1 - (1 - chance) ** (frameSeconds * 60)

export const envyLevel = (secondsWithOffer: number, secondsPerLevel: number): number => 1 + Math.floor(secondsWithOffer / secondsPerLevel)

export interface IRoundResult { name: string, seconds: number }

/** Whoever held the offer the longest wins, no matter who has it at the end. */
export const placings = (secondsWithOffer: Map<string, number>): IRoundResult[] => [...secondsWithOffer]
  .map(([name, seconds]) => ({ name, seconds }))
  .sort((a, b) => b.seconds - a.seconds)

interface IFlyingWord<Person> { from: Person, target?: Person }

const canReach = <Person>(word: IFlyingWord<Person>, person: Person) => !word.target || word.target === person

export const canCollide = <Person>(a: IFlyingWord<Person>, b: IFlyingWord<Person>) =>
  a.from !== b.from && canReach(a, b.from) && canReach(b, a.from)

export interface IPlatform { x: number, y: number, width: number }
/** chosen: the platform the runner is already on the way to. */
interface IClimb { platforms: IPlatform[], x: number, feet: number, targetX: number, chosen?: IPlatform }

const EDGE_MARGIN = 40
const MIN_CLIMB = 100
const MAX_CLIMB = 300
/** Exactly between two platforms the runner would turn around every frame, so another one has to be clearly closer. */
const LOYALTY = 80

export const closestStandingX = (platform: IPlatform, x: number) =>
  Math.min(platform.x + platform.width - EDGE_MARGIN, Math.max(platform.x + EDGE_MARGIN, x))

export const nextPlatform = ({ platforms, x, feet, targetX, chosen }: IClimb) => {
  const detour = (platform: IPlatform) =>
    Math.abs(closestStandingX(platform, x) - x) + Math.abs(closestStandingX(platform, targetX) - targetX) * 0.6
    - (platform.x === chosen?.x && platform.y === chosen.y ? LOYALTY : 0)
  const [best] = platforms
    .filter(({ y }) => y < feet - MIN_CLIMB && y > feet - MAX_CLIMB)
    .sort((a, b) => detour(a) - detour(b))
  return best && { ...best, standingX: closestStandingX(best, x) }
}
