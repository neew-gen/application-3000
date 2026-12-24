import { LanguageSwitch } from './LanguageSwitch'
import type { TLanguage } from '@/i18n/languages'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import type { IScreenState } from '../screen'

interface IProps { language: TLanguage, texts: TPageTexts, loading: IScreenState['loading'], onStart: () => void }

export function MenuWindow({ language, texts, loading, onStart }: IProps) {
  const buttonText = { busy: texts.loading, broken: texts.broken, ready: texts.start }[loading]
  return (
    <ModalWindow as="main" className="grid phone:hidden">
      <div className="mb-3 flex justify-end"><LanguageSwitch current={language} label={texts.language} /></div>
      <h1 className="mb-3 text-[34px] leading-[1.15] font-bold sm:text-[46px]">{texts.title}</h1>
      <p className="mb-5 text-[15px] leading-[1.45] sm:text-lg">{texts.intro}</p>
      <Button className="mx-auto mb-7 block" disabled={loading !== 'ready'} onClick={onStart}>{buttonText}</Button>
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[15px] sm:text-[17px]">
        {texts.keys.map(([key, action]) => (
          <div key={key} className="contents">
            <dt className="font-bold">{key}</dt>
            <dd className="text-muted">{action}</dd>
          </div>
        ))}
      </dl>
    </ModalWindow>
  )
}
