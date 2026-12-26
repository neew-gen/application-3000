'use client'
import { useState } from 'react'
import { fill } from '@/i18n/fill'
import type { TLeaderboardTexts, TPageTexts } from '@/i18n/ru'
import { RANKINGS, type TPeriod, type TRanking } from '@/lib/database'
import { Choice } from '../../components/Choice'
import { RoundLengthChoice } from '../../components/RoundLengthChoice'
import { ROUND_LENGTHS, type TRoundLength } from '../../engine/config'
import { useRoundLength } from '../../roundLength'
import { useLeaderboard } from '../useLeaderboard'
import { LeaderList } from './LeaderList'

interface IProps { texts: TLeaderboardTexts, pageTexts: TPageTexts }

const PERIODS: TPeriod[] = ['week', 'all']

export function Leaderboard({ texts, pageTexts }: IProps) {
  const [ranking, setRanking] = useState<TRanking>('offers')
  const [period, setPeriod] = useState<TPeriod>('week')
  const lastPlayed = useRoundLength()
  const [chosenLength, setChosenLength] = useState<TRoundLength>()
  const roundLength = chosenLength ?? lastPlayed
  const { leaders, hasFailed } = useLeaderboard(roundLength)

  const scoreText = (score: number) => {
    if (ranking !== 'seconds') return String(score)
    const percent = Math.min(100, Math.round(score / roundLength * 100))
    return `${fill(pageTexts.seconds, { n: score.toFixed(1) })} (${percent}%)`
  }

  return <>
    <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 short:mb-3 short:gap-x-2">
      <Choice
        label={texts.ranking} names={RANKINGS} titles={pageTexts.rankings} chosen={ranking}
        firstKey={1} onChoose={setRanking}
      />
      <RoundLengthChoice
        texts={pageTexts} chosen={roundLength}
        firstKey={RANKINGS.length + 1} clockClassName="short:hidden" onChoose={setChosenLength}
      />
      <Choice
        label={texts.period} names={PERIODS} titles={texts.periods} chosen={period}
        firstKey={RANKINGS.length + ROUND_LENGTHS.length + 1} onChoose={setPeriod}
      />
    </div>
    <section aria-label={pageTexts.rankings[ranking]} className="min-h-[50vh] overflow-hidden rounded-3xl border-5 border-ink bg-white shadow-[0_8px_0_var(--color-ink)]">
      <p className="border-b-5 border-ink bg-menu px-4 py-2.5 font-bold">{texts.notes[ranking]}</p>
      {leaders
        ? <LeaderList texts={texts} leaders={leaders[period][ranking]} scoreText={scoreText} />
        : <p role="status" className="px-4 py-3 text-muted">{hasFailed ? texts.failed : texts.loading}</p>}
    </section>
  </>
}
