import type { Metadata } from 'next'
import { Dela_Gothic_One } from 'next/font/google'
import { notFound } from 'next/navigation'
import { LANGUAGES, dictionaryOf, isLanguage } from '@/i18n/languages'
import { pageMetadata } from '@/lib/pageMetadata'
import '../globals.css'

const gameFont = Dela_Gothic_One({ weight: '400', subsets: ['cyrillic', 'latin'], variable: '--font-dela' })

export const dynamicParams = false
export const generateStaticParams = () => LANGUAGES.map(lang => ({ lang }))

export const generateMetadata = async ({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> => {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const { title, description } = dictionaryOf(lang).page
  return pageMetadata({ language: lang, page: '', title, description })
}

export default async function LanguageLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  const style = { '--color-brand': dictionaryOf(lang).game.siteColor } as React.CSSProperties
  return <html lang={lang} className={gameFont.variable} style={style}><body>{children}</body></html>
}
