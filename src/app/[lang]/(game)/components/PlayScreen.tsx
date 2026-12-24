'use client'
import { useReducer } from 'react'
import type { TLanguage } from '@/i18n/languages'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { EndWindow } from './EndWindow'
import { LevelWindow } from './LevelWindow'
import { MenuWindow } from './MenuWindow'
import { PauseWindow } from './PauseWindow'
import { PhoneWindow } from './PhoneWindow'
import { initialState, screenReducer } from '../screen'
import { useGame } from '../useGame'

interface IProps { language: TLanguage, texts: TPageTexts, gameTexts: TGameTexts }

export function PlayScreen({ language, texts, gameTexts }: IProps) {
  const [{ loading, openWindow }, dispatch] = useReducer(screenReducer, initialState)
  const { containerRef, gameRef } = useGame(gameTexts, dispatch)
  const play = () => gameRef.current?.play()

  return <>
    <div ref={containerRef} className="fixed inset-0 [&_canvas]:cursor-crosshair phone:hidden" />
    {openWindow.name === 'menu' && <MenuWindow language={language} texts={texts} loading={loading} onStart={play} />}
    {openWindow.name === 'level' && <LevelWindow texts={texts} upgrades={gameTexts.upgrades} level={openWindow.level} choices={openWindow.choices} onChoose={id => gameRef.current?.choose(id)} />}
    {openWindow.name === 'pause' && <PauseWindow texts={texts} onRestart={play} onResume={() => gameRef.current?.resume()} />}
    {openWindow.name === 'end' && <EndWindow texts={texts} you={gameTexts.you} round={openWindow.round} onAgain={play} />}
    <PhoneWindow texts={texts} />
  </>
}
