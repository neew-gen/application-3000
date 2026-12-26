'use client'
import Link from 'next/link'
import { useState } from 'react'
import { fill } from '@/i18n/fill'
import type { TLanguage } from '@/i18n/languages'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { BUTTON_LOOKS } from '@/components/buttonLooks'
import { KeyHint } from '@/components/KeyHint'
import { CombosWindow } from './CombosWindow'
import { ControlsWindow } from './ControlsWindow'
import { Logo } from './Logo'
import { RoundLengthChoice } from './RoundLengthChoice'
import { useGameContext } from '../gameContext'
import { saveRoundLength, useRoundLength } from '../roundLength'

interface IProps { language: TLanguage, texts: TPageTexts, upgrades: TGameTexts['upgrades'] }

export function Menu({ language, texts, upgrades }: IProps) {
  const { loading, nickname, startGame, changeNickname } = useGameContext()
  const roundLength = useRoundLength()
  const [openWindow, setOpenWindow] = useState<'combos' | 'controls'>()
  const closeWindow = () => setOpenWindow(undefined)
  const buttonText = { busy: texts.loading, broken: texts.broken, ready: texts.start }[loading]
  // Only the text appears smoothly: a moving parent would change the size of the yellow side.
  return <>
    <div aria-hidden className="absolute inset-0 bg-ink [clip-path:polygon(0_0,64%_0,47%_100%,0_100%)]" />
    <div aria-hidden className="absolute inset-0 bg-menu [clip-path:polygon(0_0,63.3%_0,46.3%_100%,0_100%)]" />
    <div className="relative animate-appear flex min-h-[calc(100dvh-6rem)] w-fit flex-col justify-center gap-10 short:min-h-[calc(100dvh-2rem)] filled:short:min-h-[calc(100lvh-2rem)] short:gap-4">
      <Logo title={texts.title} />
      <div className="grid justify-items-start gap-5 short:gap-2.5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 short:flex-nowrap short:gap-x-4">
          <Button look="play" className="shrink-0 short:px-8 short:py-2 short:text-2xl" hotkey="Enter" disabled={loading !== 'ready'} onClick={startGame}>{buttonText}</Button>
          {nickname && (
            <button
              type="button" title={texts.changeNickname} data-hotkey="KeyN" onClick={changeNickname}
              className="flex min-w-0 items-center gap-2 rounded-lg bg-ink px-3 py-1.5 text-white hover:underline"
            >
              <span className="truncate">{fill(texts.playingAs, { name: nickname })}</span>
              <svg viewBox="0 0 20 20" aria-hidden strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0 fill-none stroke-menu stroke-2">
                <path d="m3 17 1-4L14 3l3 3L7 16Zm9-12 3 3" />
              </svg>
              <KeyHint hotkey="KeyN" className="" />
            </button>
          )}
        </div>
        <RoundLengthChoice texts={texts} chosen={roundLength} firstKey={1} onChoose={saveRoundLength} />
        <div className="flex flex-wrap gap-4">
          <Link href={`/${language}/leaderboard`} data-hotkey="KeyL" className={BUTTON_LOOKS.quiet}>{texts.leaderboard}<KeyHint hotkey="KeyL" /></Link>
          <Button look="quiet" hotkey="KeyC" onClick={() => setOpenWindow('combos')}>{texts.combos}</Button>
          <Button look="quiet" hotkey="KeyH" onClick={() => setOpenWindow('controls')}>{texts.controls}</Button>
        </div>
      </div>
    </div>
    {openWindow === 'combos' && <CombosWindow texts={texts} upgrades={upgrades} onClose={closeWindow} />}
    {openWindow === 'controls' && <ControlsWindow texts={texts} onClose={closeWindow} />}
  </>
}
