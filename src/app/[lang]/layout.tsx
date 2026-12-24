import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LANGUAGES, isLanguage } from '@/i18n/languages'
import { pageMetadata } from '@/lib/pageMetadata'
import '../globals.css'

export const dynamicParams = false
export const generateStaticParams = () => LANGUAGES.map(lang => ({ lang }))

export const generateMetadata = async ({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> => {
  const { lang } = await params
  if (!isLanguage(lang)) notFound()
  return pageMetadata(lang, `/${lang}/`)
}

export default async function LanguageLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  return <html lang={lang}><body>{children}</body></html>
}
