import { useEffect } from 'react'
import { listenToMenuKeys } from './menuKeys'

/** The menu and every window work without a mouse. */
export const useMenuKeys = () => useEffect(() => {
  const abortController = new AbortController()
  listenToMenuKeys(abortController.signal)
  return () => abortController.abort()
}, [])
