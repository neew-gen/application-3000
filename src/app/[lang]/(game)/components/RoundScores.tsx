import { fill } from '@/i18n/fill'
import type { TPageTexts } from '@/i18n/ru'
import type { TRanking } from '@/lib/database'
import type { TRoundSaving } from '../useRoundSaving'

interface IProps { texts: TPageTexts, scores: Record<TRanking, string>, saving: TRoundSaving }

const ORDER: TRanking[] = ['seconds', 'burnt', 'level', 'offers']
const WIDEST_PLACE = 1000

/** The answer of the database comes later: its lines have their room from the start, so the buttons below never move. */
export function RoundScores({ texts, scores, saving }: IProps) {
  const statusText = { busy: texts.saving, failed: texts.notSaved, skipped: '', saved: texts.placesNote }[saving.status]
  return <>
    <dl className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4 short:gap-2">
      {ORDER.map(ranking => {
        const place = saving.status === 'saved' ? saving.places[ranking] : undefined
        return (
          <div key={ranking} className="rounded-2xl border-4 border-ink bg-sky px-4 py-3 short:px-2 short:py-2">
            <dt className="text-sm whitespace-nowrap short:tracking-tight">{texts.rankings[ranking]}</dt>
            <dd className="font-game text-3xl whitespace-nowrap short:text-2xl">{scores[ranking]}</dd>
            <dd className={`mt-1 text-sm font-bold short:mt-0 short:text-xs whitespace-nowrap ${place ? '' : 'invisible'}`}>{fill(texts.place, { n: place ?? WIDEST_PLACE })}</dd>
          </div>
        )
      })}
    </dl>
    <p role="status" className="mb-3 min-h-6 text-muted short:mb-2 short:min-h-5 short:text-sm">{statusText}</p>
  </>
}
