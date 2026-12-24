import type { TPageTexts } from '@/i18n/ru'
import { ModalWindow } from '@/components/ModalWindow'

interface IProps { texts: TPageTexts }

export function PhoneWindow({ texts }: IProps) {
  return (
    <ModalWindow className="hidden phone:grid">
      <h2 className="mb-3 text-2xl leading-[1.15] font-bold">{texts.phoneTitle}</h2>
      <p className="text-lg leading-[1.45]">{texts.phoneNote}</p>
    </ModalWindow>
  )
}
