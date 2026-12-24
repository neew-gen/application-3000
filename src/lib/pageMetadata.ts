import type { Metadata } from 'next'
import { LANGUAGES, dictionaryOf, type TLanguage } from '@/i18n/languages'
import { SITE_URL } from './site'

const LOCALES: Record<TLanguage, string> = { ru: 'ru_RU', en: 'en_US' }

export const pageMetadata = (language: TLanguage, address: '/' | `/${TLanguage}/`): Metadata => {
  const { title, description } = dictionaryOf(language).page
  const languages = { ...Object.fromEntries(LANGUAGES.map(code => [code, `/${code}/`])), 'x-default': '/' }
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: address, languages },
    openGraph: { type: 'website', title, description, url: address, locale: LOCALES[language] },
  }
}
