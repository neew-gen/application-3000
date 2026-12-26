import type { ICharacteristic } from '../engine/characteristics'
import { fill } from '@/i18n/fill'
import type { TLanguage } from '@/i18n/languages'
import type { TPageTexts } from '@/i18n/ru'

interface IProps { language: TLanguage, texts: TPageTexts['characteristics'], characteristics: ICharacteristic[] }

/** 5.3 in English, 5,3 in Russian. */
const inLanguage = (numbers: ICharacteristic['numbers'], language: TLanguage) =>
  Object.fromEntries(Object.entries(numbers).map(([name, value]) => [name, value.toLocaleString(language)]))

export function Characteristics({ language, texts, characteristics }: IProps) {
  return (
    <dl className="mb-6 columns-2 gap-10 short:mb-2.5 short:gap-6 short:text-[13px] short:leading-4.5">
      {characteristics.map(({ id, numbers, isImproved }) => (
        <div key={id} className="flex break-inside-avoid items-baseline justify-between gap-2 border-b-2 border-quiet py-1 short:py-0">
          <dt>{texts[id].name}</dt>
          <dd className={`rounded-md px-1.5 text-right font-bold ${isImproved ? 'bg-owned' : ''}`}>{fill(texts[id].value, inLanguage(numbers, language))}</dd>
        </div>
      ))}
    </dl>
  )
}
