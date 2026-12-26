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
import { adaptDifficulty, readDifficulty } from '../difficulty'
import type { IRoundLog } from '../engine/recorder'
import type { TGameEvent } from '../engine/start'
import { GameContext } from '../gameContext'
import { savedNickname, useNickname } from '../nickname'
import { fillPhoneScreen, isUprightPhone } from '../phone'
import { readRoundLength } from '../roundLength'
import { initialState, screenReducer } from '../screen'
import { useGame } from '../useGame'
import { useMenuKeys } from '../useMenuKeys'
import { useRoundSaving } from '../useRoundSaving'
import { useTurnSideways } from '../useTurnSideways'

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
    if (event.type === 'ended') adaptDifficulty(event.round.results, gameTexts.you)
    if (event.type === 'ready') void loadBotNicknames()
    // Right after the nickname is saved the round starts before React renders again.
    if (event.type === 'started' && savedNickname.read()) rememberStart()
  }
  const { containerRef, gameRef } = useGame(gameTexts, handleGameEvent)
  useMenuKeys()

  const play = () => {
    void fillPhoneScreen()
    gameRef.current?.play({ botNicknames: botNicknamesRef.current, roundSeconds: readRoundLength(), difficulty: readDifficulty() })
  }
  /** An own nickname is typed on a phone held upright, the round waits for the turn back. */
  const playSideways = () => {
    if (isUprightPhone()) dispatch({ type: 'opened', name: 'turn' })
    else play()
  }
  useTurnSideways(openWindow.name === 'turn', play)
  const askNicknameOrPlay = () => {
    gameRef.current?.allowSound()
    if (nickname) play()
    else dispatch({ type: 'opened', name: 'nickname' })
  }

  const showMenu = () => {
    gameRef.current?.showMenuBackground()
    dispatch({ type: 'opened', name: 'menu' })
  }
  const leaveTo = (page: '' | '/leaderboard') => {
    startTransition(() => {
      showMenu()
      router.push(`/${language}${page}`)
    })
  }
  const isInMenu = ['menu', 'nickname', 'rename', 'turn'].includes(openWindow.name)
  const changeNickname = () => dispatch({ type: 'opened', name: 'rename' })
  const closeRenaming = () => dispatch({ type: 'opened', name: 'menu' })

  return <GameContext value={{ loading, nickname, startGame: askNicknameOrPlay, changeNickname }}>
    <div className={`whole-screen overflow-hidden ${isInMenu ? 'bg-sky' : 'bg-ink'}`}>
      <div ref={containerRef} className={`h-full transition-opacity duration-700 ${loading === 'ready' ? '' : 'opacity-0'}`} />
    </div>
    {openWindow.name === 'menu' ? children : <RotateWindow language={language} texts={texts} onLeaderboard={showMenu} />}
    {openWindow.name === 'none' && touch && <TouchControls touch={touch} texts={texts} skillNames={gameTexts.skills} />}
    {openWindow.name === 'nickname' && <NicknameWindow texts={texts} onDone={playSideways} />}
    {openWindow.name === 'rename' && <NicknameWindow texts={texts} current={nickname ?? undefined} onDone={closeRenaming} />}
    {openWindow.name === 'level' && (
      <LevelWindow
        texts={texts} upgrades={gameTexts.upgrades} level={openWindow.level} choices={openWindow.choices} taken={openWindow.taken}
        onChoose={id => gameRef.current?.choose(id)}
      />
    )}
    {openWindow.name === 'pause' && (
      <PauseWindow
        language={language} texts={texts} upgrades={gameTexts.upgrades}
        taken={openWindow.taken} characteristics={openWindow.characteristics}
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
