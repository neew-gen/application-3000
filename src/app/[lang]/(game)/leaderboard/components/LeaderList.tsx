import type { TLeaderboardTexts } from '@/i18n/ru'
import type { ILeader } from '@/lib/database'

interface IProps { texts: TLeaderboardTexts, leaders: ILeader[], isInPercent: boolean }

const MEDALS = ['bg-[#ffc928] ring-3 ring-ink', 'bg-[#d5dae6] ring-3 ring-ink', 'bg-[#e79a5b] ring-3 ring-ink']

export function LeaderList({ texts, leaders, isInPercent }: IProps) {
  if (!leaders.length) return <p className="px-4 py-3 text-muted">{texts.empty}</p>
  return (
    <ol className="p-2 text-[17px]">
      {leaders.map(({ place, nickname, score, isYou }) => (
        <li key={nickname} className={`flex items-center gap-3 rounded-lg px-2 py-1.5 ${isYou ? 'bg-menu font-bold' : ''}`}>
          <span className={`min-w-8 rounded-full text-center leading-8 font-bold tabular-nums ${MEDALS[place - 1] ?? ''}`}>{place}</span>
          <span className="min-w-0 grow truncate">{nickname}{isYou && ` (${texts.you})`}</span>
          <span className="tabular-nums">{isInPercent ? `${score.toFixed(1)}%` : score}</span>
        </li>
      ))}
    </ol>
  )
}
