import { notFound } from 'next/navigation'
import { dictionaryOf, isLanguage } from '@/i18n/languages'
import { Menu } from './components/Menu'
import { MenuPage } from './components/MenuPage'
import { RotateWindow } from './components/RotateWindow'

export default async function HomePage({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const { page, game } = dictionaryOf(lang)
  return <>
    <MenuPage language={lang} texts={page} page="" className="phone:portrait:hidden"><Menu language={lang} texts={page} upgrades={game.upgrades} /></MenuPage>
    <RotateWindow language={lang} texts={page} />
  </>
}
