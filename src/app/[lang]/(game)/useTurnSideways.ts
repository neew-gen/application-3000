import { useEffect, useEffectEvent } from 'react'
import { listenToTurns } from './phone'

/** While it waits, calls once the phone lies on its side. */
export const useTurnSideways = (isWaiting: boolean, onTurned: () => void) => {
  const finish = useEffectEvent(onTurned)
  useEffect(() => {
    if (!isWaiting) return
    const abortController = new AbortController()
    listenToTurns(isUpright => {
      if (!isUpright) finish()
    }, abortController.signal)
    return () => abortController.abort()
  }, [isWaiting])
}
