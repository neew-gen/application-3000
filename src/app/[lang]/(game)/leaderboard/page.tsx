import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BUTTON_LOOKS } from '@/components/buttonLooks'
import { KeyHint } from '@/components/KeyHint'
import { dictionaryOf, isLanguage } from '@/i18n/languages'
import { pageMetadata } from '@/lib/pageMetadata'
import { CutOutWord } from '../components/CutOutWord'
import { MenuPage } from '../components/MenuPage'
import { Leaderboard } from './components/Leaderboard'

export const generateMetadata = async ({ params }: PageProps<'/[lang]/leaderboard'>): Promise<Metadata> => {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const { page, leaderboard } = dictionaryOf(lang)
  return pageMetadata({ language: lang, page: 'leaderboard/', title: `${leaderboard.title} · ${page.title}`, description: leaderboard.description })
}

export default async function LeaderboardPage({ params }: PageProps<'/[lang]/leaderboard'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const { page, leaderboard } = dictionaryOf(lang)
  return (
    <MenuPage language={lang} texts={page} page="leaderboard">
      <div className="mx-auto max-w-275 animate-appear">
        <div className="mb-5 flex items-center gap-5 short:mb-3 short:gap-3">
          <div>
            <h1 aria-label={leaderboard.title}><CutOutWord struck={leaderboard.struck} word={leaderboard.title} width="clamp(240px, min(90vh, 58vw, 100vw - 410px), 780px)" /></h1>
            <p className="mt-3 w-fit rounded bg-ink px-2 py-1 text-sm text-white short:mt-1.5 short:py-0.5 short:text-xs">{leaderboard.note}</p>
          </div>
          <Link href={`/${lang}`} data-hotkey="Escape" className={BUTTON_LOOKS.tab}>{leaderboard.back}<KeyHint hotkey="Escape" /></Link>
        </div>
        <Leaderboard texts={leaderboard} pageTexts={page} />
      </div>
    </MenuPage>
  )
}
