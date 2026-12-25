import { useOpenCombos } from '../combos'
import { COMBOS, type ICombo } from '../engine/combos'
import type { TUpgradeId } from '../engine/upgrades'
import { fill } from '@/i18n/fill'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { focusInPlace } from '@/components/focusInPlace'
import { ModalWindow } from '@/components/ModalWindow'

interface IComboCardProps { combo: ICombo, texts: TPageTexts, upgrades: TGameTexts['upgrades'], isOpen: boolean, taken: TUpgradeId[] }

function ComboCard({ combo: { id, parts }, texts, upgrades, isOpen, taken }: IComboCardProps) {
  const isTaken = taken.includes(id)
  const hasPart = parts.some(part => taken.includes(part))
  // A closed combo shows the part in hands, else the first one: the other has to be found.
  const isKnown = (part: TUpgradeId) => isOpen || (hasPart ? taken.includes(part) : part === parts[0])
  const recipe = [...parts].sort((a, b) => Number(isKnown(b)) - Number(isKnown(a)))
    .map(part => isKnown(part) ? `${taken.includes(part) ? '✓ ' : ''}${upgrades[part].title}` : '?')
  return (
    <li className={`grid content-start gap-1.5 rounded-2xl border-5 border-ink p-4 short:gap-1 short:px-3 short:py-2 ${isOpen ? 'bg-menu' : 'bg-ink text-white'}`}>
      <strong className="font-game text-xl leading-[1.2] font-normal short:text-lg">{isOpen ? upgrades[id].title : '?'}</strong>
      {isOpen && <span className="leading-[1.35] short:text-sm">{upgrades[id].effect}</span>}
      <span className="text-sm leading-[1.35]">{recipe.join(' + ')}</span>
      {isTaken && <span className="mt-1 w-fit rounded-lg bg-brand px-3 py-1 text-sm font-bold text-white">{texts.comboTaken}</span>}
    </li>
  )
}

interface IProps { texts: TPageTexts, upgrades: TGameTexts['upgrades'], taken?: TUpgradeId[], onClose: () => void }

/** The menu shows all combos. A paused round shows the found ones and those already begun in this round, the begun ones first. */
export function CombosWindow({ texts, upgrades, taken, onClose }: IProps) {
  const openCombos = useOpenCombos()
  const isOpen = ({ id }: ICombo) => openCombos.includes(id) || !!taken?.includes(id)
  const isBegun = ({ id, parts }: ICombo) => [id, ...parts].some(card => taken?.includes(card))
  const shownCombos = taken
    ? COMBOS.filter(combo => isOpen(combo) || isBegun(combo)).sort((a, b) => Number(isBegun(b)) - Number(isBegun(a)))
    : COMBOS
  return (
    <ModalWindow wide title={texts.combos}>
      <p className="mb-4 text-lg leading-[1.4] short:mb-2 short:text-sm">
        {texts.combosNote} {fill(texts.combosFound, { n: COMBOS.filter(isOpen).length, all: COMBOS.length })}
      </p>
      <ul className="mb-5 grid gap-3 sm:grid-cols-2 short:mb-3 short:grid-cols-3 short:gap-2">
        {shownCombos.map(combo => (
          <ComboCard key={combo.id} combo={combo} texts={texts} upgrades={upgrades} isOpen={isOpen(combo)} taken={taken ?? []} />
        ))}
      </ul>
      <div className="text-right"><Button ref={focusInPlace} hotkey="Escape" onClick={onClose}>{texts.understood}</Button></div>
    </ModalWindow>
  )
}
