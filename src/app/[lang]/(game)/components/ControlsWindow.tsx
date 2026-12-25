import { DIRECT, RELOCATION, ROUND, SICK_LEAVE, SPAM } from '../engine/config'
import { fill } from '@/i18n/fill'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { focusInPlace } from '@/components/focusInPlace'
import { ModalWindow } from '@/components/ModalWindow'

const NUMBERS = {
  round: ROUND.seconds,
  words: SPAM.shots,
  spam: SPAM.cooldown,
  direct: DIRECT.cooldown,
  sick: SICK_LEAVE.cooldown,
  move: RELOCATION.cooldown,
}

interface IKeyListProps { keys: TPageTexts['keys'], className: string }

function KeyList({ keys, className }: IKeyListProps) {
  return (
    <dl className={`mb-5 text-base leading-[1.35] short:mb-3 short:text-sm ${className}`}>
      {keys.map(([key, action]) => (
        <div key={key} className="grid grid-cols-[140px_1fr] gap-x-3 py-1 short:py-0.5">
          <dt className="font-bold">{key}</dt>
          <dd className="text-muted">{fill(action, NUMBERS)}</dd>
        </div>
      ))}
    </dl>
  )
}

interface IProps { texts: TPageTexts, onClose: () => void }

export function ControlsWindow({ texts, onClose }: IProps) {
  return (
    <ModalWindow wide title={texts.controls}>
      <p className="mb-4 text-lg leading-[1.4] short:mb-2 short:text-base">{fill(texts.intro, NUMBERS)}</p>
      <KeyList keys={texts.keys} className="phone:hidden" />
      <KeyList keys={texts.touches} className="hidden phone:block" />
      <div className="text-right"><Button ref={focusInPlace} hotkey="Escape" onClick={onClose}>{texts.understood}</Button></div>
    </ModalWindow>
  )
}
