import type { Metadata } from 'next'
import { dictionaryOf } from '@/i18n/languages'
import { pageMetadata } from '@/lib/pageMetadata'
import '../globals.css'

const { title, description } = dictionaryOf('en').page
const { alternates, openGraph, ...common } = pageMetadata({ language: 'en', page: '', title, description })
export const metadata: Metadata = { ...common, alternates: { ...alternates, canonical: '/' }, openGraph: { ...openGraph, url: '/' } }

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return <html lang="en"><body>{children}</body></html>
}
