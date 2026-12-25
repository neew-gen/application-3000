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

export function LanguageSwitch({ current, label, page }: IProps) {
  return (
    <nav aria-label={label} className="flex gap-4 text-base">
      {LANGUAGES.map(language => language === current
        ? <span key={language} aria-current="page" className="font-bold">{LANGUAGE_NAMES[language]}</span>
        : (
          <Link
            key={language} href={page ? `/${language}/${page}` : `/${language}`} hrefLang={language} lang={language}
            className="text-focus underline" onClick={() => remember(language)}
          >
            {LANGUAGE_NAMES[language]}
          </Link>
        ))}
    </nav>
  )
}
