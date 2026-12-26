import { createContext, use } from 'react'
import type { IScreenState } from './screen'

interface IGameContext {
  loading: IScreenState['loading']
  nickname: string | null
  startGame: () => void
  changeNickname: () => void
}

export const GameContext = createContext<IGameContext | null>(null)

export const useGameContext = () => {
  const context = use(GameContext)
  if (!context) throw new Error('The menu lives only inside GameScreen')
  return context
}
