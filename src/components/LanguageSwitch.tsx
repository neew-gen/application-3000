'use client'
import Link from 'next/link'
import { LANGUAGES, LANGUAGE_KEY, LANGUAGE_NAMES, type TLanguage } from '@/i18n/languages'

const remember = (language: TLanguage) => {
  try {
    localStorage.setItem(LANGUAGE_KEY, language)
  }
  catch {
    // Storage is closed in a private window: the address still keeps the language.
  }
}

interface IProps { current: TLanguage, label: string, page: '' | 'leaderboard' }

const HALF = 'grid min-w-12 place-items-center px-2.5 font-game text-sm uppercase'

/** Looks like the other buttons of the corner: two halves, the yellow one is on. */
export function LanguageSwitch({ current, label, page }: IProps) {
  return (
    <nav aria-label={label} className="flex h-12 divide-x-4 divide-ink overflow-hidden rounded-xl border-4 border-ink bg-white">
      {LANGUAGES.map(language => language === current
        ? <span key={language} aria-current="page" title={LANGUAGE_NAMES[language]} className={`${HALF} bg-menu`}>{language}</span>
        : (
          <Link
            key={language} href={page ? `/${language}/${page}` : `/${language}`} hrefLang={language} lang={language}
            aria-label={LANGUAGE_NAMES[language]} title={LANGUAGE_NAMES[language]} onClick={() => remember(language)}
            className={`${HALF} hover:bg-highlight focus-visible:-outline-offset-4`}
          >
            {language}
          </Link>
        ))}
    </nav>
  )
}
