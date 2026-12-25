import { useEffect, useState } from 'react'
import { RANKINGS, getLeaderboard, type ILeader, type TPeriod, type TRanking } from '@/lib/database'

type TLeaders = Record<TPeriod, Record<TRanking, ILeader[]>>

const loadPeriod = async (period: TPeriod) => {
  const lists = await Promise.all(RANKINGS.map(async ranking => [ranking, await getLeaderboard(ranking, period)] as const))
  return Object.fromEntries(lists) as TLeaders[TPeriod]
}

/** All lists come at once, so switching between them never waits. */
export const useLeaderboard = () => {
  const [leaders, setLeaders] = useState<TLeaders | null>(null)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    let isUnmounted = false

    const load = async () => {
      try {
        const [week, all] = await Promise.all([loadPeriod('week'), loadPeriod('all')])
        if (!isUnmounted) setLeaders({ week, all })
      }
      catch (error) {
        console.warn(error)
        if (!isUnmounted) setHasFailed(true)
      }
    }

    void load()

    return () => {
      isUnmounted = true
    }
  }, [])

  return { leaders, hasFailed }
}
