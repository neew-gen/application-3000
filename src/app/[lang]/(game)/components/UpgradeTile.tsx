import { isCombo } from '../engine/combos'
import { UPGRADE_STICKERS } from '../engine/stickers/upgradeStickers'
import type { TUpgradeId } from '../engine/upgrades'
import { Sticker } from './Sticker'

/** No id: the player has not found this card yet. */
interface IProps { id?: TUpgradeId, isMarked?: boolean, isTaken?: boolean }

const TILE = 'grid size-10 shrink-0 place-items-center rounded-xl border-3 border-ink short:size-8 short:rounded-lg'

export function UpgradeTile({ id, isMarked, isTaken }: IProps) {
  if (!id) return <span className={`${TILE} border-dashed font-game text-xl short:text-base`}>?</span>
  const ownLook = isTaken ? 'bg-owned' : 'bg-white'
  return (
    <span className={`${TILE} ${isCombo(id) ? 'bg-menu' : ownLook} ${isMarked ? 'ring-4 ring-menu' : ''}`}>
      <Sticker shapes={UPGRADE_STICKERS[id]} className="size-8 short:size-6" />
    </span>
  )
}
