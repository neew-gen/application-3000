import type { IRoundEnd } from '../engine/Arena'
import { fill } from '@/i18n/fill'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'

interface IProps { texts: TPageTexts, you: string, round: IRoundEnd, onAgain: () => void }

export function EndWindow({ texts, you, round: { results, winner, winnerIs, rivalsBurnt }, onAgain }: IProps) {
  const verdict = { player: texts.won, hr: texts.hrWon, bot: fill(texts.lost, { name: winner }) }[winnerIs]
  const letter = { player: texts.wonLetter, hr: texts.hrWonLetter, bot: texts.lostLetter }[winnerIs]
  return (
    <ModalWindow label={verdict}>
      <h2 className="mb-3 text-[32px] leading-[1.15] font-bold">{verdict}</h2>
      <p className="mb-5 text-lg leading-[1.45]">{letter} {fill(texts.burntOut, { n: rivalsBurnt })}</p>
      <ol className="mb-7 list-decimal pl-7 text-lg">
        {results.slice(0, 6).map(({ name, seconds }) => (
          <li key={name} className={`py-1.5 ${name === you ? 'font-bold' : ''}`}>
            {name}<span className="float-right text-muted tabular-nums">{fill(name === winner ? texts.lastHolder : texts.seconds, { n: seconds.toFixed(1) })}</span>
          </li>
        ))}
      </ol>
      <Button className="mx-auto block" onClick={onAgain}>{texts.again}</Button>
    </ModalWindow>
  )
}
