import type { TUpgradeId } from '../engine/upgrades'
import { fill } from '@/i18n/fill'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { ModalWindow } from '@/components/ModalWindow'

interface IProps { texts: TPageTexts, upgrades: TGameTexts['upgrades'], level: number, choices: TUpgradeId[], onChoose: (id: TUpgradeId) => void }

export function LevelWindow({ texts, upgrades, level, choices, onChoose }: IProps) {
  const heading = fill(texts.levelUp, { n: level })
  return (
    <ModalWindow wide label={heading}>
      <h2 className="mb-3 text-2xl leading-[1.15] font-bold sm:text-[32px]">{heading}</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {choices.map(id => {
          const { title, note, effect } = upgrades[id]
          return (
            <button key={id} type="button" className="flex flex-col items-start gap-2.5 rounded-[10px] border-4 border-ink bg-white p-5 text-left hover:bg-highlight sm:min-h-50" onClick={() => onChoose(id)}>
              <strong className="text-[23px] leading-[1.15]">{title}</strong>
              <span className="leading-[1.35] text-muted">{note}</span>
              <span className="mt-auto text-[17px] font-bold text-brand-dark">{effect}</span>
            </button>
          )
        })}
      </div>
    </ModalWindow>
  )
}
