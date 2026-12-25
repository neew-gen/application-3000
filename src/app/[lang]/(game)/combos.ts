import { useSyncExternalStore } from 'react'
import { isCombo, type TComboId } from './engine/combos'
import { makeSavedValue } from './savedValue'

const savedCombos = makeSavedValue('combos')
const parse = (saved: string | null) => (saved ?? '').split(',').filter(isCombo)

export const rememberCombo = (id: TComboId) => savedCombos.save([...new Set([...parse(savedCombos.read()), id])].join(','))

/** The combos this player has ever collected. */
export const useOpenCombos = () => parse(useSyncExternalStore(savedCombos.subscribe, savedCombos.read, () => null))
