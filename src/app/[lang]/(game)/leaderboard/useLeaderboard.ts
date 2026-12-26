import { useEffect, useState } from 'react'
import { LISTS, getLeaderboard, type ILeader, type TList, type TPeriod } from '@/lib/database'
import type { TRoundLength } from '../engine/config'

type TLeaders = Record<TPeriod, Record<TList, ILeader[]>>

const loadPeriod = async (period: TPeriod, roundLength: TRoundLength) => {
  const leaders = await Promise.all(LISTS.map(list => getLeaderboard(list, period, roundLength)))
  return Object.fromEntries(LISTS.map((list, i) => [list, leaders[i]])) as TLeaders[TPeriod]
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
