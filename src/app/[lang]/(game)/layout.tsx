import { notFound } from 'next/navigation'
import { dictionaryOf, isLanguage } from '@/i18n/languages'
import { GameScreen } from './components/GameScreen'

export default async function GameLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const { game, page } = dictionaryOf(lang)
  // The key makes a new game for a new language: the words are drawn into its pictures.
  return <GameScreen key={lang} language={lang} texts={page} gameTexts={game}>{children}</GameScreen>
}
