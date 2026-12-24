import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'

interface IProps { texts: TPageTexts, onRestart: () => void, onResume: () => void }

export function PauseWindow({ texts, onRestart, onResume }: IProps) {
  return (
    <ModalWindow label={texts.pause}>
      <h2 className="mb-3 text-[32px] leading-[1.15] font-bold">{texts.pause}</h2>
      <p className="mb-5 text-lg leading-[1.45]">{texts.pauseNote}</p>
      <div className="flex flex-wrap justify-end gap-3">
        <Button look="quiet" onClick={onRestart}>{texts.restart}</Button>
        <Button autoFocus onClick={onResume}>{texts.resume}</Button>
      </div>
    </ModalWindow>
  )
}
