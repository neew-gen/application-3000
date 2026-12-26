import Link from 'next/link'
import type { TLanguage } from '@/i18n/languages'
import type { TPageTexts } from '@/i18n/ru'
import { BUTTON_LOOKS } from '@/components/buttonLooks'
import { ModalWindow } from '@/components/ModalWindow'

interface IProps { language: TLanguage, texts: TPageTexts, onLeaderboard?: () => void }

/** Covers the game on a phone held upright. */
export function RotateWindow({ language, texts, onLeaderboard }: IProps) {
  return (
    <ModalWindow title={texts.rotateTitle} className="z-3 hidden bg-sky phone:portrait:grid">
      <svg viewBox="0 0 120 90" aria-hidden className="mx-auto mb-4 h-28 fill-white stroke-ink stroke-5" strokeLinejoin="round" strokeLinecap="round">
        <rect x="12" y="8" width="38" height="68" rx="7" className="fill-quiet" strokeDasharray="7 8" />
        <rect x="42" y="44" width="68" height="38" rx="7" className="fill-menu" />
        <path d="M66 12q24 0 26 20m-9-7 9 9 9-9" className="fill-none stroke-brand" />
      </svg>
      <p className="mb-5 text-lg leading-[1.45]">{texts.rotateNote}</p>
      <div className="text-right">
        <Link href={`/${language}/leaderboard`} className={BUTTON_LOOKS.quiet} onNavigate={onLeaderboard}>{texts.leaderboard}</Link>
      </div>
    </ModalWindow>
  )
}
