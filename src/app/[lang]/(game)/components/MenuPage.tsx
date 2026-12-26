import type { TLanguage } from '@/i18n/languages'
import type { TPageTexts } from '@/i18n/ru'
import { LanguageSwitch } from '@/components/LanguageSwitch'
import { FullScreenButton } from './FullScreenButton'
import { SoundButton } from './SoundButton'

interface IProps { language: TLanguage, texts: TPageTexts, page: '' | 'leaderboard', className?: string, children: React.ReactNode }

/** One frame for every page of the menu: the corner stays where it is while the middle changes. */
export function MenuPage({ language, texts, page, className = '', children }: IProps) {
  return (
    <main className={`whole-screen overflow-auto px-5 pt-18 pb-6 sm:px-16 short:px-8 short:pt-4 short:pb-4 ${className}`}>
      <div className="absolute top-5 right-5 z-1 flex gap-3">
        <FullScreenButton texts={texts} />
        <SoundButton texts={texts} />
        <LanguageSwitch current={language} label={texts.language} page={page} />
      </div>
      {children}
    </main>
  )
}
