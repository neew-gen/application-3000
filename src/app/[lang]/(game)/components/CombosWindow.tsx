import { useOpenCombos } from '../combos'
import { COMBOS, type ICombo } from '../engine/combos'
import { UPGRADE_STICKERS } from '../engine/stickers/upgradeStickers'
import type { TUpgradeId } from '../engine/upgrades'
import { fill } from '@/i18n/fill'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { focusInPlace } from '@/components/focusInPlace'
import { ModalWindow } from '@/components/ModalWindow'
import { Sticker } from './Sticker'

interface IComboCardProps { combo: ICombo, upgrades: TGameTexts['upgrades'], isOpen: boolean, taken: TUpgradeId[] }

function ComboCard({ combo: { id, parts }, upgrades, isOpen, taken }: IComboCardProps) {
  const isTaken = taken.includes(id)
  const hasPart = parts.some(part => taken.includes(part))
  // A closed combo shows the part in hands, else the first one: the other has to be found.
  const isKnown = (part: TUpgradeId) => isOpen || (hasPart ? taken.includes(part) : part === parts[0])
  const recipe = [...parts].sort((a, b) => Number(isKnown(b)) - Number(isKnown(a)))
  const openLook = isTaken ? 'bg-owned' : 'bg-menu'
  const look = isOpen ? openLook : 'bg-ink text-white'
  return (
    <li className={`grid content-start gap-1.5 rounded-2xl border-5 border-ink p-4 short:gap-1 short:px-3 short:py-2 ${look}`}>
      <span className="flex items-center gap-2">
        {isOpen && <Sticker shapes={UPGRADE_STICKERS[id]} className="size-14 short:size-10" />}
        <strong className="font-game text-xl leading-[1.2] font-normal short:text-sm short:leading-[1.2]">{isOpen ? `${isTaken ? '✓ ' : ''}${upgrades[id].title}` : '?'}</strong>
      </span>
      {isOpen && <span className="leading-[1.35] short:text-sm">{upgrades[id].effect}</span>}
      <span className="flex flex-wrap items-center gap-x-1.5 text-sm leading-[1.35]">
        {recipe.map((part, i) => (
          <span key={part} className="flex items-center gap-1">
            {i > 0 && ' + '}
            {isKnown(part) && <Sticker shapes={UPGRADE_STICKERS[part]} className="size-8 short:size-6" />}
            <span className={taken.includes(part) && isKnown(part) && !isTaken ? 'rounded-md bg-owned px-1.5 py-0.5 text-ink' : ''}>
              {isKnown(part) ? `${taken.includes(part) ? '✓ ' : ''}${upgrades[part].title}` : '?'}
            </span>
          </span>
        ))}
      </span>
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
      <ul className="mb-5 grid gap-3 sm:grid-cols-2 short:mb-3 short:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] short:gap-2">
        {shownCombos.map(combo => (
          <ComboCard key={combo.id} combo={combo} upgrades={upgrades} isOpen={isOpen(combo)} taken={taken ?? []} />
        ))}
      </ul>
      <div className="text-right"><Button ref={focusInPlace} hotkey="Escape" onClick={onClose}>{texts.understood}</Button></div>
    </ModalWindow>
  )
}
