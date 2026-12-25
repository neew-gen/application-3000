import type { SupabaseClient } from '@supabase/supabase-js'
import type { TLanguage } from '@/i18n/languages'
import type { Database, Json } from './database.types'

// Without the variables the game talks to the local Supabase. Its key is the same for everybody and opens nothing else.
const DATABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321'
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'
const FOREIGN_KEY_VIOLATION = '23503'

export const RANKINGS = ['offers', 'share', 'burnt', 'level'] as const
export type TRanking = typeof RANKINGS[number]
export type TPeriod = 'week' | 'all'
export type TNicknameStatus = 'saved' | 'taken' | 'invalid'
export interface ILeader { place: number, nickname: string, score: number, isYou: boolean }
export type TPlaces = Partial<Record<TRanking, number>>

let client: SupabaseClient<Database> | undefined

const getClient = async () => {
  const { createClient } = await import('@supabase/supabase-js')
  client ??= createClient<Database>(DATABASE_URL, PUBLISHABLE_KEY, {
    // The last request of a round is sent while the page is already closing.
    global: { fetch: (input, init) => fetch(input, { ...init, keepalive: true }) },
  })
  return client
}

const getSignedInClient = async () => {
  const signedInClient = await getClient()
  const { data: { session } } = await signedInClient.auth.getSession()
  if (!session) {
    const { error } = await signedInClient.auth.signInAnonymously()
    if (error) throw error
  }
  return signedInClient
}

export const takeNickname = async (wanted: string) => {
  const { data: rows, error } = await (await getSignedInClient()).rpc('take_nickname', { wanted })
  if (error) throw error
  return rows[0] as { status: TNicknameStatus, nickname: string }
}

export const startRound = async (language: TLanguage, device: 'computer' | 'phone') => {
  const { data: roundId, error } = await (await getSignedInClient()).rpc('start_round', { language, device })
  if (error) throw error
  return roundId
}

/** The author has deleted this player, or the browser lost the sign-in and kept the nickname. */
export const isUnknownPlayer = (error: unknown) => (error as { code?: string }).code === FOREIGN_KEY_VIOLATION

interface IFinishedRound { round_id: string, result: Record<string, Json>, events: Json }

export const finishRound = async (round: IFinishedRound): Promise<TPlaces> => {
  const { data: rows, error } = await (await getClient()).rpc('finish_round', { ...round })
  if (error) throw error
  return Object.fromEntries(rows.map(({ ranking, place }) => [ranking, place]))
}

export const getLeaderboard = async (ranking: TRanking, period: TPeriod): Promise<ILeader[]> => {
  const { data: rows, error } = await (await getClient()).rpc('get_leaderboard', { ranking, period })
  if (error) throw error
  return rows.map(({ is_you: isYou, ...leader }) => ({ ...leader, isYou }))
}

export const getBotNicknames = async () => {
  const { data: nicknames, error } = await (await getClient()).rpc('get_bot_nicknames')
  if (error) throw error
  return nicknames
}
