import type { IRecipe } from '../engine/combos'
import type { TUpgradeId } from '../engine/upgrades'
import { fill } from '@/i18n/fill'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { UpgradeTile } from './UpgradeTile'

interface IProps { id: TUpgradeId, isTaken: boolean, recipe: IRecipe, texts: TPageTexts, upgrades: TGameTexts['upgrades'] }

interface IPartProps { name?: string, isFaded?: boolean, children: React.ReactNode }

function Part({ name, isFaded, children }: IPartProps) {
  return (
    <span className={`grid content-start justify-items-center gap-1.5 text-center ${isFaded ? 'opacity-50' : ''}`}>
      {children}
      <span aria-hidden className="text-[11px] leading-[1.1] short:text-[clamp(9px,1.36vw,10px)]">{name}</span>
    </span>
  )
}

/** Card + ? = ? until the player has collected the combo at least once: what it makes is a surprise. */
export function ComboRecipe({ id, isTaken, recipe: { combo, otherPart, isOpen, isReady }, texts, upgrades }: IProps) {
  const names = { combo: upgrades[combo].title, part: upgrades[otherPart].title }
  return (
    <span className="grid grid-cols-[1fr_auto_1fr_auto_1fr] font-bold *:data-sign:mt-2 *:data-sign:short:mt-1">
      <Part name={upgrades[id].title}><UpgradeTile id={id} isMarked isTaken={isTaken} /></Part>
      <span data-sign>+</span>
      <Part name={isOpen ? names.part : undefined} isFaded={isOpen && !isReady}>
        <UpgradeTile id={isOpen ? otherPart : undefined} isTaken={isReady} />
      </Part>
      <span data-sign>=</span>
      <Part name={isOpen ? names.combo : undefined}><UpgradeTile id={isOpen ? combo : undefined} /></Part>
      {isOpen && <span className="sr-only">{fill(isReady ? texts.comboReady : texts.comboWith, names)}</span>}
    </span>
  )
}
