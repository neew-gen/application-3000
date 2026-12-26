'use client'
import { useState, useSyncExternalStore } from 'react'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import { fillPhoneScreen, isInstalled, isIphone } from '../phone'

interface IProps { texts: TPageTexts }

const neverChanges = () => () => {}

/** Safari shows this picture on the button instead of the word. */
const ShareIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="mb-1 inline size-6 fill-none stroke-ink stroke-2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 10H5v11h14V10h-3M12 15V3M8 7l4-4 4 4" />
  </svg>
)

/** On Android the button fills the screen at once. An iPhone does it only for a page opened from the home screen,
 * a browser inside another app never does: there the button tells what to do. */
export function FullScreenButton({ texts }: IProps) {
  const [isExplaining, setIsExplaining] = useState(false)
  const isUseless = useSyncExternalStore(neverChanges, isInstalled, () => false)
  const handleClick = async () => {
    const isFilled = await fillPhoneScreen()
    setIsExplaining(!isFilled)
  }
  if (isUseless) return null

  return <>
    <button
      type="button" aria-label={texts.fullScreen} title={texts.fullScreen} onClick={handleClick}
      className="hidden size-12 place-items-center rounded-xl border-4 border-ink bg-white phone:grid filled:hidden"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-ink stroke-3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
      </svg>
    </button>
    {isExplaining && (
      <ModalWindow title={texts.fullScreen}>
        {isIphone()
          ? <>
              <p className="mb-2 text-lg short:text-base">{texts.fullScreenOnIphone}</p>
              <ol className="mb-4 list-decimal pl-6 text-lg leading-[1.45] font-bold short:mb-3 short:text-base">
                {texts.fullScreenSteps.map((step, i) => <li key={step}>{step} {i === 0 && <ShareIcon />}</li>)}
              </ol>
            </>
          : <p className="mb-4 text-lg short:mb-3 short:text-base">{texts.noFullScreen}</p>}
        <div className="text-right"><Button autoFocus hotkey="Escape" onClick={() => setIsExplaining(false)}>{texts.understood}</Button></div>
      </ModalWindow>
    )}
  </>
}
