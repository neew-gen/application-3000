import { pageMetadata } from '@/lib/pageMetadata'
import '../globals.css'

export const metadata = pageMetadata('en', '/')

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return <html lang="en"><body>{children}</body></html>
}
