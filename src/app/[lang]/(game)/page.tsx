import { notFound } from 'next/navigation'
import { PlayScreen } from './components/PlayScreen'
import { dictionaryOf, isLanguage } from '@/i18n/languages'

export default async function GamePage({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const { game, page } = dictionaryOf(lang)
  // The key makes a new game for a new language: the words are drawn into its pictures.
  return <PlayScreen key={lang} language={lang} texts={page} gameTexts={game} />
}
