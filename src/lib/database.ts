import type { SupabaseClient } from '@supabase/supabase-js'
import type { TLanguage } from '@/i18n/languages'
import type { Database, Json } from './database.types'

// Without the variables the game talks to the local Supabase. Its key is the same for everybody and opens nothing else.
const DATABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321'
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'
const FOREIGN_KEY_VIOLATION = '23503'

/** Of the best game or, with "total", of all games together. */
export const LISTS = ['offers', 'seconds', 'seconds_total', 'burnt', 'burnt_total', 'level'] as const
export type TList = typeof LISTS[number]
export type TRanking = Exclude<TList, `${string}_total`>
export type TPeriod = 'week' | 'all'
export type TNicknameStatus = 'saved' | 'taken' | 'invalid' | 'too_soon'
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

/** The first nickname or a new one, the results stay. Numbered: a taken one gets a number after it instead of a refusal. */
export const takeNickname = async (wanted: string, isNumbered: boolean) => {
  const signedInClient = await getSignedInClient()
  const { data: rows, error } = await signedInClient.rpc('take_nickname', { wanted, numbered: isNumbered })
  if (error) throw error
  return rows[0] as { status: TNicknameStatus, nickname: string }
}

export const startRound = async (language: TLanguage, device: 'computer' | 'phone', roundSeconds: number) => {
  const signedInClient = await getSignedInClient()
  const { data: roundId, error } = await signedInClient.rpc('start_round', { language, device, round_seconds: roundSeconds })
  if (error) throw error
  return roundId
}

/** The author has deleted this player, or the browser lost the sign-in and kept the nickname. */
export const isUnknownPlayer = (error: unknown) => (error as { code?: string }).code === FOREIGN_KEY_VIOLATION

interface IFinishedRound { round_id: string, result: Record<string, Json>, events: Json }

export const finishRound = async (round: IFinishedRound): Promise<TPlaces> => {
  const database = await getClient()
  const { data: rows, error } = await database.rpc('finish_round', { ...round })
  if (error) throw error
  return Object.fromEntries(rows.map(({ ranking, place }) => [ranking, place]))
}

export const getLeaderboard = async (list: TList, period: TPeriod, roundSeconds: number): Promise<ILeader[]> => {
  const database = await getClient()
  const { data: rows, error } = await database.rpc('get_leaderboard', { ranking: list, period, round_seconds: roundSeconds })
  if (error) throw error
  return rows.map(({ is_you: isYou, ...leader }) => ({ ...leader, isYou }))
}

export const getBotNicknames = async () => {
  const database = await getClient()
  const { data: nicknames, error } = await database.rpc('get_bot_nicknames')
  if (error) throw error
  return nicknames
}
