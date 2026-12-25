'use client'
import { useState } from 'react'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import { fillPhoneScreen } from '../phone'

interface IProps { texts: TPageTexts }

/** iPhone lets only a page opened from the home screen fill the screen, so there the button explains how to put it there. */
export function FullScreenButton({ texts }: IProps) {
  const [isExplaining, setIsExplaining] = useState(false)
  const handleClick = () => {
    if (document.fullscreenEnabled) void fillPhoneScreen()
    else setIsExplaining(true)
  }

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
        <ol className="mb-4 list-decimal pl-6 text-lg leading-[1.45] short:mb-3 short:text-base">
          {texts.fullScreenSteps.map(step => <li key={step}>{step}</li>)}
        </ol>
        <p className="mb-4 text-muted short:mb-3 short:text-sm">{texts.hideBar}</p>
        <div className="text-right"><Button autoFocus hotkey="Escape" onClick={() => setIsExplaining(false)}>{texts.understood}</Button></div>
      </ModalWindow>
    )}
  </>
}
