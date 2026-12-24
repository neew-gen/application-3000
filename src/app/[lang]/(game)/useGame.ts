import { useEffect, useEffectEvent, useRef } from 'react'
import type { IGameControls, TGameEvent } from './engine/start'
import type { TGameTexts } from '@/i18n/ru'

/** The same as the phone: variant in globals.css. */
const PHONE = '(pointer: coarse) and (not (any-pointer: fine))'

export const useGame = (texts: TGameTexts, onEvent: (event: TGameEvent) => void) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<IGameControls>(null)
  const reportEvent = useEffectEvent(onEvent)

  useEffect(() => {
    if (matchMedia(PHONE).matches) return
    let isUnmounted = false

    const loadGame = async () => {
      try {
        const { startGame } = await import('./engine/start')
        if (isUnmounted || !containerRef.current) return
        gameRef.current = startGame(containerRef.current, texts, event => reportEvent(event))
      }
      catch (error) {
        if (isUnmounted) return
        console.error(error)
        reportEvent({ type: 'broken' })
      }
    }

    void loadGame()

    return () => {
      isUnmounted = true
      gameRef.current?.destroy()
      gameRef.current = null
    }
  }, [texts])

  return { containerRef, gameRef }
}
