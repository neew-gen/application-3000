import type { IRoundEnd } from '../engine/Arena'
import { fill } from '@/i18n/fill'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import type { TRoundSaving } from '../useRoundSaving'
import { RoundScores } from './RoundScores'
import { Stamp } from './Stamp'

interface IProps {
  texts: TPageTexts
  gameTexts: TGameTexts
  round: IRoundEnd
  saving: TRoundSaving
  onAgain: () => void
  onMenu: () => void
  onLeaderboard: () => void
}

export function EndWindow({ texts, gameTexts, round, saving, onAgain, onMenu, onLeaderboard }: IProps) {
  const { results, winner, winnerIs, rivalsBurnt, level } = round
  const verdict = { player: texts.won, hr: texts.hrWon, bot: fill(texts.lost, { name: winner }) }[winnerIs]
  const letter = { player: texts.wonLetter, hr: texts.hrWonLetter, bot: texts.lostLetter }[winnerIs]
  const hasWon = winnerIs === 'player'
  const seconds = results.find(({ name }) => name === gameTexts.you)?.seconds ?? 0
  const scores = {
    seconds: fill(texts.seconds, { n: seconds.toFixed(1) }),
    burnt: String(rivalsBurnt),
    level: String(level),
    offers: hasWon ? '+1' : '0',
  }
  return (
    <ModalWindow
      wide interruptsFight title={verdict} band={hasWon ? 'yellow' : 'red'}
      sticker={(
        <span aria-hidden className="float-right -mt-7 mr-6 ml-3 animate-stamp">
          <Stamp className="text-4xl">{hasWon ? gameTexts.offer : gameTexts.stamp}</Stamp>
        </span>
      )}
    >
      <p className="mb-4 text-lg leading-[1.45] short:mb-2 short:text-base">
        {letter} {!hasWon && fill(texts.winnerHeld, { n: results[0].seconds.toFixed(1) })}
      </p>
      <RoundScores texts={texts} scores={scores} saving={saving} />
      <div className="flex flex-wrap justify-end gap-3 short:gap-x-2">
        <Button look="quiet" hotkey="KeyX" onClick={onMenu}>{texts.menu}</Button>
        <Button look="quiet" hotkey="KeyL" onClick={onLeaderboard}>{texts.leaderboard}</Button>
        <Button hotkey="Enter" onClick={onAgain}>{texts.again}</Button>
      </div>
    </ModalWindow>
  )
}
