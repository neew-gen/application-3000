import { useEffect, useState } from 'react'
import { RANKINGS, getLeaderboard, type ILeader, type TPeriod, type TRanking } from '@/lib/database'
import type { TRoundLength } from '../engine/config'

type TLeaders = Record<TPeriod, Record<TRanking, ILeader[]>>

const loadPeriod = async (period: TPeriod, roundLength: TRoundLength) => {
  const lists = await Promise.all(RANKINGS.map(ranking => getLeaderboard(ranking, period, roundLength)))
  return Object.fromEntries(RANKINGS.map((ranking, i) => [ranking, lists[i]])) as TLeaders[TPeriod]
}

/** All lists of one length of a round come at once, so switching between them never waits. */
export const useLeaderboard = (roundLength: TRoundLength) => {
  const [loaded, setLoaded] = useState<Partial<Record<TRoundLength, TLeaders | 'failed'>>>({})

  useEffect(() => {
    let isOutdated = false
    const remember = (answer: TLeaders | 'failed') => {
      if (!isOutdated) setLoaded(before => ({ ...before, [roundLength]: answer }))
    }

    const load = async () => {
      try {
        const [week, all] = await Promise.all([loadPeriod('week', roundLength), loadPeriod('all', roundLength)])
        remember({ week, all })
      }
      catch (error) {
        console.warn(error)
        remember('failed')
      }
    }

    void load()

    return () => {
      isOutdated = true
    }
  }, [roundLength])

  const answer = loaded[roundLength]
  return answer === 'failed' ? { hasFailed: true } : { leaders: answer, hasFailed: false }
}
