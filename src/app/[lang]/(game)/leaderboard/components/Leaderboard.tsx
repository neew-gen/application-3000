'use client'
import { useState } from 'react'
import { fill } from '@/i18n/fill'
import type { TLeaderboardTexts, TPageTexts } from '@/i18n/ru'
import { LISTS, type TList, type TPeriod } from '@/lib/database'
import { clockOf } from '../../engine/clock'
import { ROUND_LENGTHS, type TRoundLength } from '../../engine/config'
import { useRoundLength } from '../../roundLength'
import { longTime } from '../longTime'
import { useLeaderboard } from '../useLeaderboard'
import { Filter } from './Filter'
import { LeaderList } from './LeaderList'

interface IProps { texts: TLeaderboardTexts, pageTexts: TPageTexts }

const PERIODS: TPeriod[] = ['week', 'all']

export function Leaderboard({ texts, pageTexts }: IProps) {
  const [list, setList] = useState<TList>('offers')
  const [period, setPeriod] = useState<TPeriod>('week')
  const lastPlayed = useRoundLength()
  const [chosenLength, setChosenLength] = useState<TRoundLength>()
  const roundLength = chosenLength ?? lastPlayed
  const { leaders, hasFailed } = useLeaderboard(roundLength)

  const lengthTitle = (length: TRoundLength) => `${pageTexts.rounds[length]} ${clockOf(length)}`
  const lengthTitles = { 90: lengthTitle(90), 120: lengthTitle(120), 180: lengthTitle(180) }

  const scoreText = (score: number) => {
    if (list === 'seconds_total') return longTime(score, pageTexts.seconds, texts.minutes)
    if (list !== 'seconds') return String(score)
    const percent = Math.min(100, Math.round(score / roundLength * 100))
    return `${fill(pageTexts.seconds, { n: score.toFixed(1) })} (${percent}%)`
  }

  return (
    <section aria-label={texts.lists[list]} className="min-h-[50vh] overflow-hidden rounded-3xl border-5 border-ink bg-white shadow-[0_8px_0_var(--color-ink)]">
      <div className="grid gap-3 border-b-5 border-ink bg-menu px-4 pt-3 pb-4 sm:grid-cols-[1.9fr_1.5fr_1.1fr] short:gap-2 short:px-3 short:pt-1.5 short:pb-2.5">
        <Filter label={texts.list} names={LISTS} titles={texts.lists} chosen={list} hotkey="Digit1" onChoose={setList} />
        <Filter label={texts.mode} names={ROUND_LENGTHS} titles={lengthTitles} chosen={roundLength} hotkey="Digit2" onChoose={setChosenLength} />
        <Filter label={texts.period} names={PERIODS} titles={texts.periods} chosen={period} hotkey="Digit3" onChoose={setPeriod} />
      </div>
      {leaders
        ? <LeaderList texts={texts} leaders={leaders[period][list]} scoreText={scoreText} />
        : <p role="status" className="px-4 py-3 text-muted">{hasFailed ? texts.failed : texts.loading}</p>}
    </section>
  )
}
