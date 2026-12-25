'use client'
import { useRouter } from 'next/navigation'
import { startTransition, useReducer } from 'react'
import type { TLanguage } from '@/i18n/languages'
import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import { EndWindow } from './EndWindow'
import { LevelWindow } from './LevelWindow'
import { NicknameWindow } from './NicknameWindow'
import { PauseWindow } from './PauseWindow'
import { RotateWindow } from './RotateWindow'
import { TouchControls } from './TouchControls'
import { rememberCombo } from '../combos'
import { isCombo } from '../engine/combos'
import type { IRoundLog } from '../engine/recorder'
import type { TGameEvent } from '../engine/start'
import { GameContext } from '../gameContext'
import { savedNickname, useNickname } from '../nickname'
import { fillPhoneScreen } from '../phone'
import { initialState, screenReducer } from '../screen'
import { useGame } from '../useGame'
import { useMenuKeys } from '../useMenuKeys'
import { useRoundSaving } from '../useRoundSaving'

interface IProps { language: TLanguage, texts: TPageTexts, gameTexts: TGameTexts, children: React.ReactNode }

/** The game lives here for all its pages: the menu and the leaderboard change in front of it without loading it again. */
export function GameScreen({ language, texts, gameTexts, children }: IProps) {
  const router = useRouter()
  const [{ loading, openWindow, touch }, dispatch] = useReducer(screenReducer, initialState)
  const nickname = useNickname()
  const { botNicknamesRef, loadBotNicknames, rememberStart, saveRound } = useRoundSaving(language, gameTexts.you)

  const showSaving = async (log: IRoundLog) => {
    const saving = await saveRound(log)
    if (log.outcome === 'finished') dispatch({ type: 'saved', saving })
  }
  const handleGameEvent = (event: TGameEvent) => {
    if (event.type === 'logged') {
      void showSaving(event.log)
      return
    }
    dispatch(event)
    if (event.type === 'level-chosen' && isCombo(event.id)) rememberCombo(event.id)
    if (event.type === 'ready') void loadBotNicknames()
    // Right after the nickname is saved the round starts before React renders again.
    if (event.type === 'started' && savedNickname.read()) rememberStart()
  }
  const { containerRef, gameRef } = useGame(gameTexts, handleGameEvent)
  useMenuKeys()

  const play = () => {
    void fillPhoneScreen()
    gameRef.current?.play(botNicknamesRef.current)
  }
  const askNicknameOrPlay = () => {
    gameRef.current?.allowSound()
    if (nickname) play()
    else dispatch({ type: 'opened', name: 'nickname' })
  }

  const leaveTo = (page: '' | '/leaderboard') => {
    gameRef.current?.showMenuBackground()
    startTransition(() => {
      dispatch({ type: 'opened', name: 'menu' })
      router.push(`/${language}${page}`)
    })
  }
  const isInMenu = openWindow.name === 'menu' || openWindow.name === 'nickname'

  return <GameContext value={{ loading, nickname, startGame: askNicknameOrPlay }}>
    <div className={`fixed inset-0 overflow-hidden ${isInMenu ? 'bg-sky' : 'bg-ink'}`}>
      <div ref={containerRef} className={`h-full transition-opacity duration-700 ${loading === 'ready' ? '' : 'opacity-0'}`} />
    </div>
    {openWindow.name === 'menu' ? children : <RotateWindow language={language} texts={texts} />}
    {openWindow.name === 'none' && touch && <TouchControls touch={touch} texts={texts} skillNames={gameTexts.skills} />}
    {openWindow.name === 'nickname' && <NicknameWindow texts={texts} onPlay={play} />}
    {openWindow.name === 'level' && (
      <LevelWindow
        texts={texts} upgrades={gameTexts.upgrades} level={openWindow.level} choices={openWindow.choices} taken={openWindow.taken}
        onChoose={id => gameRef.current?.choose(id)}
      />
    )}
    {openWindow.name === 'pause' && (
      <PauseWindow
        texts={texts} upgrades={gameTexts.upgrades} taken={openWindow.taken}
        onRestart={play} onResume={() => gameRef.current?.resume()} onMenu={() => leaveTo('')}
      />
    )}
    {openWindow.name === 'end' && (
      <EndWindow
        texts={texts} gameTexts={gameTexts} round={openWindow.round} saving={openWindow.saving}
        onAgain={play} onMenu={() => leaveTo('')} onLeaderboard={() => leaveTo('/leaderboard')}
      />
    )}
  </GameContext>
}
