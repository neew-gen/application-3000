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
      <div className="mx-auto max-w-275">
        <div className="mb-5 flex items-center gap-5 short:mb-3">
          <h1 aria-label={leaderboard.title}><CutOutWord word={leaderboard.title} width="clamp(200px, 60vh, 520px)" /></h1>
          <Link href={`/${lang}`} data-hotkey="Escape" className={BUTTON_LOOKS.tab}>{leaderboard.back}<KeyHint hotkey="Escape" /></Link>
        </div>
        <Leaderboard texts={leaderboard} />
      </div>
    </MenuPage>
  )
}
