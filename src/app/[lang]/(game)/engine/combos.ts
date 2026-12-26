import type { IUpgrade, TUpgradeId } from './upgrades.ts'

export type TComboId = 'spambot' | 'eternal' | 'pull' | 'nomad' | 'chain' | 'ram' | 'leech' | 'career'
export interface ICombo extends IUpgrade { id: TComboId, parts: [TUpgradeId, TUpgradeId] }

/** Golden cards: offered only to whoever has both parts, each changes the game till the end of the round. */
export const COMBOS: ICombo[] = [
  { id: 'spambot', max: 1, parts: ['spam', 'fire'], apply: stats => { stats.endlessSpam = true } },
  { id: 'eternal', max: 1, parts: ['sick', 'chronic'], apply: stats => { stats.angryShield = true } },
  { id: 'pull', max: 1, parts: ['direct', 'damage'], apply: stats => { stats.stealingJump = true } },
  { id: 'nomad', max: 1, parts: ['move', 'jump'], apply: stats => { stats.leavesDecoy = true } },
  { id: 'chain', max: 1, parts: ['burst', 'extra'], apply: stats => { stats.chainsBursts = true } },
  { id: 'ram', max: 1, parts: ['speed', 'size'], apply: stats => { stats.rams = true } },
  { id: 'leech', max: 1, parts: ['pierce', 'heal'], apply: stats => { stats.healsByHits = true } },
  { id: 'career', max: 1, parts: ['feast', 'health'], apply: stats => { stats.growsByBurns = true } },
]

export const isCombo = (id: string): id is TComboId => COMBOS.some(combo => combo.id === id)

export const readyCombo = (takenUpgrades: Map<string, number>) =>
  COMBOS.find(({ id, parts }) => !takenUpgrades.has(id) && parts.every(part => takenUpgrades.has(part)))

interface IOwnedCards { taken: TUpgradeId[], openCombos: TComboId[] }
export interface IRecipe { combo: TComboId, otherPart: TUpgradeId, isOpen: boolean, isReady: boolean }

/** The combo a card is a half of. Nothing to tell once the combo is collected in this round. */
export const recipeOf = (id: TUpgradeId, { taken, openCombos }: IOwnedCards): IRecipe | undefined => {
  const combo = COMBOS.find(({ parts }) => parts.includes(id))
  if (!combo || taken.includes(combo.id)) return undefined
  const otherPart = combo.parts[combo.parts[0] === id ? 1 : 0]
  return { combo: combo.id, otherPart, isOpen: openCombos.includes(combo.id), isReady: taken.includes(otherPart) }
}
