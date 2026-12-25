import type { MetadataRoute } from 'next'
import { LANGUAGES } from '@/i18n/languages'
import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-static'

const PAGES = ['', 'leaderboard/']

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(page => {
    const languages = Object.fromEntries(LANGUAGES.map(language => [language, `${SITE_URL}/${language}/${page}`]))
    return LANGUAGES.map(language => ({ url: languages[language], alternates: { languages } }))
  })
}
