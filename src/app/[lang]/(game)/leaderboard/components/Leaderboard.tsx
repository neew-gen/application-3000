'use client'
import { useState } from 'react'
import type { TLeaderboardTexts } from '@/i18n/ru'
import { RANKINGS, type TPeriod, type TRanking } from '@/lib/database'
import { Button } from '@/components/Button'
import { useLeaderboard } from '../useLeaderboard'
import { LeaderList } from './LeaderList'

interface IChoiceProps<Name extends string> {
  label: string
  names: readonly Name[]
  titles: Record<Name, string>
  chosen: Name
  /** The number key of the first button, the others follow. */
  firstKey: number
  onChoose: (name: Name) => void
}

function Choice<Name extends string>({ label, names, titles, chosen, firstKey, onChoose }: IChoiceProps<Name>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {names.map((name, i) => (
        <Button
          key={name} look="tab" hotkey={`Digit${firstKey + i}`} aria-pressed={name === chosen} onClick={() => onChoose(name)}
        >
          {titles[name]}
        </Button>
      ))}
    </div>
  )
}

interface IProps { texts: TLeaderboardTexts }

const PERIODS: TPeriod[] = ['week', 'all']

export function Leaderboard({ texts }: IProps) {
  const [ranking, setRanking] = useState<TRanking>('offers')
  const [period, setPeriod] = useState<TPeriod>('week')
  const { leaders, hasFailed } = useLeaderboard()
  return <>
    <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 short:mb-3 short:gap-x-4">
      <Choice
        label={texts.ranking} names={RANKINGS} titles={texts.rankings} chosen={ranking}
        firstKey={1} onChoose={setRanking}
      />
      <Choice
        label={texts.period} names={PERIODS} titles={texts.periods} chosen={period}
        firstKey={RANKINGS.length + 1} onChoose={setPeriod}
      />
    </div>
    <section aria-label={texts.rankings[ranking]} className="min-h-[50vh] overflow-hidden rounded-3xl border-5 border-ink bg-white shadow-[0_8px_0_var(--color-ink)]">
      <p className="border-b-5 border-ink bg-menu px-4 py-2.5 font-bold">{texts.notes[ranking]}</p>
      {leaders
        ? <LeaderList texts={texts} leaders={leaders[period][ranking]} isInPercent={ranking === 'share'} />
        : <p role="status" className="px-4 py-3 text-muted">{hasFailed ? texts.failed : texts.loading}</p>}
    </section>
  </>
}
