import { useState } from 'react'
import type { TUpgradeId } from '../engine/upgrades'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import { CombosWindow } from './CombosWindow'
import { SoundButton } from './SoundButton'

interface IProps {
  texts: TPageTexts
  upgrades: TGameTexts['upgrades']
  taken: TUpgradeId[]
  onRestart: () => void
  onResume: () => void
  onMenu: () => void
}

export function PauseWindow({ texts, upgrades, taken, onRestart, onResume, onMenu }: IProps) {
  const [areCombosOpen, setAreCombosOpen] = useState(false)
  if (areCombosOpen) return <CombosWindow texts={texts} upgrades={upgrades} taken={taken} onClose={() => setAreCombosOpen(false)} />
  return (
    <ModalWindow wide title={texts.pause}>
      <div className="mb-6 flex items-center justify-between gap-4 short:mb-4">
        <p className="text-lg leading-[1.45]">{texts.pauseNote}</p>
        <SoundButton texts={texts} />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button look="quiet" hotkey="KeyC" onClick={() => setAreCombosOpen(true)}>{texts.combos}</Button>
        <Button look="quiet" hotkey="KeyX" onClick={onMenu}>{texts.menu}</Button>
        <Button look="quiet" hotkey="KeyR" onClick={onRestart}>{texts.restart}</Button>
        <Button autoFocus hotkey="Escape" onClick={onResume}>{texts.resume}</Button>
      </div>
    </ModalWindow>
  )
}
