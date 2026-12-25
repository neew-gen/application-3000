import type { Metadata } from 'next'
import { LANGUAGES, dictionaryOf, type TLanguage } from '@/i18n/languages'
import { SITE_URL } from './site'

const LOCALES: Record<TLanguage, string> = { ru: 'ru_RU', en: 'en_US' }

interface IPage { language: TLanguage, page: '' | 'leaderboard/', title: string, description: string }

export const pageMetadata = ({ language, page, title, description }: IPage): Metadata => {
  const address = `/${language}/${page}`
  const preview = { url: `/previews/${language}.png`, width: 1200, height: 630, alt: title }
  const languages = Object.fromEntries(LANGUAGES.map(code => [code, `/${code}/${page}`]))
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: address, languages: { ...languages, 'x-default': page ? `/en/${page}` : '/' } },
    // Its scope is the whole site: without it another language is another site for the game on the home screen.
    manifest: `/${language}.webmanifest`,
    icons: { icon: `/icons/${language}-192.png`, apple: `/icons/${language}-180.png` },
    // Opened from the home screen of an iPhone the game has no address bar. Next writes only the name without "apple".
    appleWebApp: { capable: true, title: dictionaryOf(language).page.appName, statusBarStyle: 'black-translucent' },
    other: { 'apple-mobile-web-app-capable': 'yes' },
    openGraph: { type: 'website', title, description, url: address, locale: LOCALES[language], images: [preview] },
    twitter: { card: 'summary_large_image', title, description, images: [preview] },
  }
}
