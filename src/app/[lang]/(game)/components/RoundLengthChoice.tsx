import type { TPageTexts } from '@/i18n/ru'
import { clockOf } from '../engine/clock'
import { ROUND_LENGTHS, type TRoundLength } from '../engine/config'
import { Choice } from './Choice'

interface IProps {
  texts: TPageTexts
  chosen: TRoundLength
  firstKey: number
  clockClassName?: string
  onChoose: (length: TRoundLength) => void
}

export function RoundLengthChoice({ texts, clockClassName = '', ...choice }: IProps) {
  const titleOf = (length: TRoundLength) => (
    <>{texts.rounds[length]} <span className={`font-sans font-bold ${clockClassName}`}>{clockOf(length)}</span></>
  )
  const titles = { 90: titleOf(90), 120: titleOf(120), 180: titleOf(180) }
  return <Choice label={texts.round} names={ROUND_LENGTHS} titles={titles} {...choice} />
}
