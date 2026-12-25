import { useOpenCombos } from '../combos'
import { COMBOS, isCombo } from '../engine/combos'
import type { TUpgradeId } from '../engine/upgrades'
import { fill } from '@/i18n/fill'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { KeyHint } from '@/components/KeyHint'
import { ModalWindow } from '@/components/ModalWindow'

interface IComboNoteProps { id: TUpgradeId, taken: TUpgradeId[], texts: TPageTexts, upgrades: TGameTexts['upgrades'] }

/** What the card makes together with another one. Only for the combos this player has already found. */
function ComboNote({ id, taken, texts, upgrades }: IComboNoteProps) {
  const openCombos = useOpenCombos()
  const combo = COMBOS.find(({ id: comboId, parts }) => parts.includes(id) && openCombos.includes(comboId))
  if (!combo || taken.includes(id)) return null
  const otherPart = combo.parts[combo.parts[0] === id ? 1 : 0]
  const isReady = taken.includes(otherPart)
  return (
    <span className={`rounded-lg px-3 py-1 text-sm font-bold ${isReady ? 'bg-brand text-white' : 'bg-white'}`}>
      {fill(isReady ? texts.comboReady : texts.comboWith, { combo: upgrades[combo.id].title, part: upgrades[otherPart].title })}
    </span>
  )
}

interface IProps {
  texts: TPageTexts
  upgrades: TGameTexts['upgrades']
  /** Not set when the cards are from the benefits found on the map. */
  level?: number
  choices: TUpgradeId[]
  taken: TUpgradeId[]
  onChoose: (id: TUpgradeId) => void
}

const CARD = 'flex flex-col items-start gap-2.5 rounded-2xl border-5 border-ink p-5 text-left shadow-[0_6px_0_var(--color-ink)] '
  + 'transition-[rotate,translate] duration-100 hover:-translate-y-1 hover:-rotate-1 sm:min-h-55 short:min-h-0 short:gap-1.5 short:p-3'

const LOOKS = { usual: 'bg-sky hover:bg-menu focus-visible:bg-menu', golden: 'bg-menu outline-6 outline-brand' }

export function LevelWindow({ texts, upgrades, level, choices, taken, onChoose }: IProps) {
  const heading = level ? fill(texts.levelUp, { n: level }) : texts.benefitsFound
  return (
    <ModalWindow wide interruptsFight title={heading}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {choices.map((id, i) => {
          const { title, note, effect } = upgrades[id]
          return (
            <button key={id} type="button" className={`relative ${CARD} ${LOOKS[isCombo(id) ? 'golden' : 'usual']}`} onClick={() => onChoose(id)}>
              <KeyHint hotkey={`Digit${i + 1}`} className="absolute top-3 right-3 bg-white" />
              {isCombo(id) && <span className="rounded-lg bg-brand px-3 py-1 text-sm font-bold text-white">{texts.combo}</span>}
              <strong className="pr-8 font-game text-xl leading-[1.2] font-normal">{title}</strong>
              <span className="leading-[1.35]">{note}</span>
              <ComboNote id={id} taken={taken} texts={texts} upgrades={upgrades} />
              <span className="mt-auto rounded-lg bg-ink px-3 py-1.5 text-[17px] font-bold text-white">{effect}</span>
            </button>
          )
        })}
      </div>
    </ModalWindow>
  )
}
