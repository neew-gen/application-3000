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
import { useGameContext } from '../gameContext'

interface IProps { language: TLanguage, texts: TPageTexts, upgrades: TGameTexts['upgrades'] }

export function Menu({ language, texts, upgrades }: IProps) {
  const { loading, nickname, startGame } = useGameContext()
  const [openWindow, setOpenWindow] = useState<'combos' | 'controls'>()
  const closeWindow = () => setOpenWindow(undefined)
  const buttonText = { busy: texts.loading, broken: texts.broken, ready: texts.start }[loading]
  return <>
    <div aria-hidden className="absolute inset-0 bg-ink [clip-path:polygon(0_0,64%_0,47%_100%,0_100%)]" />
    <div aria-hidden className="absolute inset-0 bg-menu [clip-path:polygon(0_0,63.3%_0,46.3%_100%,0_100%)]" />
    <div className="relative flex min-h-[calc(100dvh-6rem)] w-fit flex-col justify-center gap-10 short:min-h-[calc(100dvh-2rem)] short:gap-4">
      <Logo title={texts.title} />
      <div className="grid justify-items-start gap-5 short:gap-3">
        <Button look="play" className="short:px-8 short:py-3 short:text-2xl" hotkey="Enter" disabled={loading !== 'ready'} onClick={startGame}>{buttonText}</Button>
        <div className="flex flex-wrap gap-4">
          <Link href={`/${language}/leaderboard`} data-hotkey="KeyL" className={BUTTON_LOOKS.quiet}>{texts.leaderboard}<KeyHint hotkey="KeyL" /></Link>
          <Button look="quiet" hotkey="KeyC" onClick={() => setOpenWindow('combos')}>{texts.combos}</Button>
          <Button look="quiet" hotkey="KeyH" onClick={() => setOpenWindow('controls')}>{texts.controls}</Button>
        </div>
        {nickname && <p className="mt-1 rounded-lg bg-ink px-3 py-1.5 text-white">{fill(texts.playingAs, { name: nickname })}</p>}
      </div>
    </div>
    {openWindow === 'combos' && <CombosWindow texts={texts} upgrades={upgrades} onClose={closeWindow} />}
    {openWindow === 'controls' && <ControlsWindow texts={texts} onClose={closeWindow} />}
  </>
}
