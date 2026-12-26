import { useRef } from 'react'
import type { TLanguage } from '@/i18n/languages'
import { finishRound, getBotNicknames, isUnknownPlayer, startRound, type TPlaces } from '@/lib/database'
import type { Json } from '@/lib/database.types'
import type { IRoundLog } from './engine/recorder'
import { savedNickname } from './nickname'
import { isPhone } from './phone'
import { readRoundLength } from './roundLength'
import { roundResult } from './roundResult'
import { soundMode } from './engine/sound'

export type TRoundSaving = { status: 'busy' | 'failed' | 'skipped' } | { status: 'saved', places: TPlaces }

/** The fight never waits for the database: without it everything works, only the result is not saved. */
export const useRoundSaving = (language: TLanguage, playerName: string) => {
  const roundIdRef = useRef<Promise<string | null>>(null)
  const botNicknamesRef = useRef<string[]>([])

  const loadBotNicknames = async () => {
    try {
      botNicknamesRef.current = await getBotNicknames()
    }
    catch {
      botNicknamesRef.current = []
    }
  }

  const rememberStart = () => {
    roundIdRef.current = startRound(language, isPhone() ? 'phone' : 'computer', readRoundLength()).catch((error: unknown) => {
      if (isUnknownPlayer(error)) savedNickname.save(null)
      return null
    })
  }

  const saveRound = async (log: IRoundLog): Promise<TRoundSaving> => {
    const startedRound = roundIdRef.current
    roundIdRef.current = null
    if (!startedRound) return { status: 'skipped' }
    const result = { ...roundResult(log, playerName), sound: soundMode() }
    try {
      const roundId = await startedRound
      if (!roundId) return { status: 'failed' }
      const round = { round_id: roundId, result, events: log.events as Json }
      const places = await finishRound(round)
      return { status: 'saved', places }
    }
    catch {
      return { status: 'failed' }
    }
  }

  return { botNicknamesRef, loadBotNicknames, rememberStart, saveRound }
}
