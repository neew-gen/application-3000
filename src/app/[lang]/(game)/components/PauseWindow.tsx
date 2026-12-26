import { useState } from 'react'
import type { ICharacteristic } from '../engine/characteristics'
import type { TUpgradeId } from '../engine/upgrades'
import type { TLanguage } from '@/i18n/languages'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import { Characteristics } from './Characteristics'
import { CombosWindow } from './CombosWindow'
import { SoundButton } from './SoundButton'

/** Four buttons and the sound: narrower than usual, otherwise the main one goes to the next line. */
const IN_ONE_ROW = 'lg:px-5 short:px-3! short:text-[15px]!'

interface IProps {
  language: TLanguage
  texts: TPageTexts
  upgrades: TGameTexts['upgrades']
  taken: TUpgradeId[]
  characteristics: ICharacteristic[]
  onRestart: () => void
  onResume: () => void
  onMenu: () => void
}

export function PauseWindow({ language, texts, upgrades, taken, characteristics, onRestart, onResume, onMenu }: IProps) {
  const [areCombosOpen, setAreCombosOpen] = useState(false)
  if (areCombosOpen) return <CombosWindow texts={texts} upgrades={upgrades} taken={taken} onClose={() => setAreCombosOpen(false)} />
  return (
    <ModalWindow wide title={texts.pause}>
      <p className="mb-4 text-lg leading-[1.45] short:hidden">{texts.pauseNote}</p>
      <Characteristics language={language} texts={texts.characteristics} characteristics={characteristics} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div className="mr-auto"><SoundButton texts={texts} /></div>
        <Button look="quiet" className={IN_ONE_ROW} hotkey="KeyC" onClick={() => setAreCombosOpen(true)}>{texts.combos}</Button>
        <Button look="quiet" className={IN_ONE_ROW} hotkey="KeyX" onClick={onMenu}>{texts.menu}</Button>
        <Button look="quiet" className={IN_ONE_ROW} hotkey="KeyR" onClick={onRestart}>{texts.restart}</Button>
        <Button autoFocus className={IN_ONE_ROW} hotkey="Escape" onClick={onResume}>{texts.resume}</Button>
      </div>
    </ModalWindow>
  )
}
