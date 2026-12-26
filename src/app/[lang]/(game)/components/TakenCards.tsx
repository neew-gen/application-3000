import { useState } from 'react'
import type { TUpgradeId } from '../engine/upgrades'
import type { TGameTexts } from '@/i18n/ru'
import { UpgradeTile } from './UpgradeTile'

interface IProps { label: string, taken: TUpgradeId[], upgrades: TGameTexts['upgrades'] }

export function TakenCards({ label, taken, upgrades }: IProps) {
  const [explained, setExplained] = useState<TUpgradeId>()
  const hide = () => setExplained(undefined)
  return (
    <div className="relative mt-5 flex flex-wrap items-center font-bold short:mt-2 short:text-sm">
      <span className="mr-1.5">{label}</span>
      {taken.map(id => {
        const explain = () => setExplained(id)
        return (
          // A tap does not focus a button in Safari, so the click is needed besides the focus.
          <button
            key={id} type="button" aria-label={`${upgrades[id].title}. ${upgrades[id].effect}`} className="rounded-xl px-0.75 py-1.5"
            onClick={explain} onFocus={explain} onBlur={hide} onMouseEnter={explain} onMouseLeave={hide}
          >
            <UpgradeTile id={id} isTaken />
          </button>
        )
      })}
      {explained && (
        <span aria-hidden className="pointer-events-none absolute bottom-full left-0 z-1 max-w-full rounded-xl bg-ink px-4 py-2.5 text-base leading-[1.3] text-white short:text-sm">
          {upgrades[explained].title}
          <span className="block font-normal">{upgrades[explained].effect}</span>
        </span>
      )}
    </div>
  )
}
