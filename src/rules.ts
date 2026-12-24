import { CROWD } from './config.ts'

export const crowdSize = (second: number): number => {
  const next = CROWD.findIndex(([at]) => at > second)
  if (next === -1) return CROWD[CROWD.length - 1][1]
  const [from, a] = CROWD[Math.max(0, next - 1)], [to, b] = CROWD[next]
  return Math.floor(a + (b - a) * (second - from) / (to - from))
}

/** 0 fresh, 1 dented, 2 about to burn out. */
export const paperStage = (health: number): 0 | 1 | 2 => health > 66 ? 0 : health > 33 ? 1 : 2

/** 0 calm … 4 red. */
export const redness = (patience: number): number => Math.min(4, Math.max(0, Math.floor((100 - patience) / 20)))

/** A chance given per 1/60 of a second, turned into the chance for a frame of any length: bots are the same on every screen. */
export const chanceIn = (chance: number, step: number): number => 1 - (1 - chance) ** (step * 60)

/** How many times harder everybody hits the one who has held the offer for so long. */
export const envy = (seconds: number, every: number): number => 1 + Math.floor(seconds / every)

export interface Result { name: string, seconds: number }

/** The last holder wins, the rest go by the time they held the offer. */
export const placings = (held: Map<string, number>, winner: string): Result[] => [...held]
  .map(([name, seconds]) => ({ name, seconds }))
  .sort((a, b) => Number(b.name === winner) - Number(a.name === winner) || b.seconds - a.seconds)

interface Word<Person> { from: Person, target?: Person }

/** Do two flying words belong to the same fight? Only then they knock each other out. No target means it is for everybody. */
export const isExchange = <Person>(a: Word<Person>, b: Word<Person>) =>
  a.from !== b.from && (!a.target || a.target === b.from) && (!b.target || b.target === a.from)

export interface Walkway { x: number, y: number, w: number }

/** The card to climb next on the way up: within a double jump, close to the walker and to the target. */
export const nextStep = (cards: Walkway[], x: number, feet: number, targetX: number) => {
  const inside = (card: Walkway, at: number) => Math.min(card.x + card.w - 40, Math.max(card.x + 40, at))
  const cost = (card: Walkway) => Math.abs(inside(card, x) - x) + Math.abs(inside(card, targetX) - targetX) * 0.6
  const [best] = cards.filter(card => card.y < feet - 100 && card.y > feet - 300).sort((a, b) => cost(a) - cost(b))
  return best && { ...best, goal: inside(best, x) }
}
