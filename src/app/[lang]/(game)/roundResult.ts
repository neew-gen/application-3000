import type { IRoundLog } from './engine/recorder.ts'

const roundToTenth = (value: number) => Math.round(value * 10) / 10

/** What stays in the database forever, named as its columns. The events themselves are deleted after a month. */
export const roundResult = (log: IRoundLog, playerName: string) => {
  const { outcome, winnerIs, seconds, held, rivalsBurnt, level, difficulty, events } = log
  const detailsOf = <Details>(what: string) => events.filter(([, name]) => name === what).map(([, , details]) => details as Details)
  const pickups = events.filter(([, what, details]) => what === 'offer' && (details as { to: string }).to === playerName)
  const skillUses: Record<string, number> = {}
  for (const skill of detailsOf<string>('skill')) skillUses[skill] = (skillUses[skill] ?? 0) + 1

  return {
    outcome,
    winner: winnerIs ?? null,
    played_seconds: roundToTenth(seconds),
    offer_seconds: roundToTenth(held),
    first_offer_second: pickups[0]?.[0] ?? null,
    offer_pickups: pickups.length,
    rivals_burnt: rivalsBurnt,
    burnouts: detailsOf<{ who: string }>('burn').filter(({ who }) => who === playerName).length,
    hits_taken: detailsOf('hit').length,
    pauses: detailsOf('pause').length,
    level,
    difficulty,
    upgrades_offered: detailsOf<string[]>('cards').flat(),
    upgrades_taken: detailsOf<string>('card'),
    skill_uses: skillUses,
  }
}
