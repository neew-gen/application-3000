import { useSyncExternalStore } from 'react'
import { makeSavedValue } from './savedValue'

export const savedNickname = makeSavedValue('nickname')

export const useNickname = () => useSyncExternalStore(savedNickname.subscribe, savedNickname.read, () => null)
