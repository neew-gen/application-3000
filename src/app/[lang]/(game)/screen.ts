import type { IRoundEnd } from './engine/Arena.ts'
import type { TGameEvent } from './engine/start.ts'
import type { TUpgradeId } from './engine/upgrades.ts'

export interface IScreenState {
  loading: 'busy' | 'ready' | 'broken'
  openWindow: { name: 'menu' } | { name: 'none' } | { name: 'pause' } | { name: 'level', level: number, choices: TUpgradeId[] } | { name: 'end', round: IRoundEnd }
}

export const initialState: IScreenState = { loading: 'busy', openWindow: { name: 'menu' } }

export const screenReducer = (state: IScreenState, event: TGameEvent): IScreenState => {
  switch (event.type) {
    case 'ready': case 'broken': return { ...state, loading: event.type }
    case 'started': case 'resumed': case 'level-chosen': return { ...state, openWindow: { name: 'none' } }
    case 'paused': return { ...state, openWindow: { name: 'pause' } }
    case 'level-up': return { ...state, openWindow: { name: 'level', level: event.level, choices: event.choices } }
    case 'ended': return { ...state, openWindow: { name: 'end', round: event.round } }
  }
}
