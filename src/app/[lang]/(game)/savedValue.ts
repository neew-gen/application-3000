/** A string kept in the browser. In a private window the storage may be closed: then it lives until the page is closed. */
export const makeSavedValue = (key: string) => {
  const listeners = new Set<() => void>()
  let unsavedValue: string | null = null

  return {
    read: () => {
      try {
        return localStorage.getItem(key)
      }
      catch {
        return unsavedValue
      }
    },
    save: (value: string | null) => {
      unsavedValue = value
      try {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      }
      catch {
        // The value stays in unsavedValue.
      }
      for (const notify of listeners) notify()
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
