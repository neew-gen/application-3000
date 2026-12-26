import { useSyncExternalStore } from 'react'
import { ROUND_LENGTHS } from './engine/config'
import { makeSavedValue } from './savedValue'

const savedLength = makeSavedValue('round-seconds')

export const readRoundLength = () => ROUND_LENGTHS.find(length => String(length) === savedLength.read()) ?? ROUND_LENGTHS[0]
export const saveRoundLength = (length: number) => savedLength.save(String(length))
export const useRoundLength = () => useSyncExternalStore(savedLength.subscribe, readRoundLength, () => ROUND_LENGTHS[0])
