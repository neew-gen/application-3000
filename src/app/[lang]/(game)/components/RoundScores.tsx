import { fill } from '@/i18n/fill'
import type { TPageTexts } from '@/i18n/ru'
import type { TRanking } from '@/lib/database'
import type { TRoundSaving } from '../useRoundSaving'

interface IProps { texts: TPageTexts, scores: Record<TRanking, string>, saving: TRoundSaving }

const ORDER: TRanking[] = ['share', 'burnt', 'level', 'offers']

export function RoundScores({ texts, scores, saving }: IProps) {
  return <>
    <dl className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4 short:gap-2">
      {ORDER.map(ranking => {
        const place = saving.status === 'saved' ? saving.places[ranking] : undefined
        return (
          <div key={ranking} className="rounded-2xl border-4 border-ink bg-sky px-4 py-3 short:px-3 short:py-2">
            <dt className="text-sm">{texts.scores[ranking]}</dt>
            <dd className="font-game text-3xl whitespace-nowrap short:text-2xl">{scores[ranking]}</dd>
            {place && <dd className="mt-1 text-sm font-bold">{fill(texts.place, { n: place })}</dd>}
          </div>
        )
      })}
    </dl>
    {(saving.status === 'busy' || saving.status === 'failed') && (
      <p role="status" className="mb-3 text-muted short:text-sm">{saving.status === 'busy' ? texts.saving : texts.notSaved}</p>
    )}
  </>
}
