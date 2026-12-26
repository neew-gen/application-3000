import { DIRECT, RELOCATION, SICK_LEAVE, SPAM } from '../engine/config'
import { fill } from '@/i18n/fill'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { focusInPlace } from '@/components/focusInPlace'
import { ModalWindow } from '@/components/ModalWindow'

const NUMBERS = {
  words: SPAM.shots,
  spam: SPAM.cooldown,
  direct: DIRECT.cooldown,
  sick: SICK_LEAVE.cooldown,
  move: RELOCATION.cooldown,
}

interface IProps { texts: TPageTexts, onClose: () => void }

export function ControlsWindow({ texts, onClose }: IProps) {
  return (
    <ModalWindow wide title={texts.controls}>
      <p className="mb-3 text-lg leading-[1.4] short:mb-2 short:text-base">{texts.intro}</p>
      <dl className="mb-3 text-base leading-[1.35] short:text-sm">
        {texts.controlRows.map(({ key, touch, action }) => (
          <div key={key} className={`grid grid-cols-[185px_1fr] phone:grid-cols-[140px_1fr] gap-x-3 py-0.5 ${touch ? '' : 'phone:hidden'}`}>
            <dt className="font-bold">
              <span className="phone:hidden">{key}</span>
              <span className="hidden phone:inline">{touch}</span>
            </dt>
            <dd className="text-muted">{fill(action, NUMBERS)}</dd>
          </div>
        ))}
      </dl>
      <div className="text-right"><Button ref={focusInPlace} hotkey="Escape" onClick={onClose}>{texts.understood}</Button></div>
    </ModalWindow>
  )
}
