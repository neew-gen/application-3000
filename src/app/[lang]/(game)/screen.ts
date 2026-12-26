import type { IRoundEnd } from './engine/Arena.ts'
import type { ICharacteristic } from './engine/characteristics.ts'
import type { ITouchControls, TGameEvent } from './engine/start.ts'
import type { TUpgradeId } from './engine/upgrades.ts'
import type { TRoundSaving } from './useRoundSaving.ts'

type TOpenWindow =
  | { name: 'none' | 'menu' | 'nickname' | 'rename' | 'turn' }
  | { name: 'pause', taken: TUpgradeId[], characteristics: ICharacteristic[] }
  | { name: 'level', level?: number, choices: TUpgradeId[], taken: TUpgradeId[] }
  | { name: 'end', round: IRoundEnd, saving: TRoundSaving }

/** The touch controls are there only on a phone. */
export interface IScreenState { loading: 'busy' | 'ready' | 'broken', openWindow: TOpenWindow, touch?: ITouchControls }

type TScreenEvent =
  | Exclude<TGameEvent, { type: 'logged' }>
  | { type: 'opened', name: 'menu' | 'nickname' | 'rename' | 'turn' }
  | { type: 'saved', saving: TRoundSaving }

export const initialState: IScreenState = { loading: 'busy', openWindow: { name: 'menu' } }

export const screenReducer = (state: IScreenState, event: TScreenEvent): IScreenState => {
  const { openWindow } = state
  switch (event.type) {
    case 'broken': return { ...state, loading: 'broken' }
    case 'ready': return { ...state, loading: 'ready', touch: event.touch }
    case 'opened': return { ...state, openWindow: { name: event.name } }
    case 'started': case 'resumed': case 'level-chosen': return { ...state, openWindow: { name: 'none' } }
    case 'paused': return { ...state, openWindow: { name: 'pause', taken: event.taken, characteristics: event.characteristics } }
    case 'level-up': return { ...state, openWindow: { name: 'level', level: event.level, choices: event.choices, taken: event.taken } }
    case 'ended': return { ...state, openWindow: { name: 'end', round: event.round, saving: { status: 'busy' } } }
    // The answer may come after the next round has started.
    case 'saved': return openWindow.name === 'end' ? { ...state, openWindow: { ...openWindow, saving: event.saving } } : state
  }
}
