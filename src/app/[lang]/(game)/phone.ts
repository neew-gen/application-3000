/** No keyboard and no mouse. The same as the phone: variant in globals.css. */
const PHONE = '(pointer: coarse) and (not (any-pointer: fine))'

export const isPhone = () => matchMedia(PHONE).matches

export const isIphone = () => navigator.userAgent.includes('iPhone')

const UPRIGHT = '(orientation: portrait)'
export const isUprightPhone = () => isPhone() && matchMedia(UPRIGHT).matches

export const listenToTurns = (onTurn: (isUpright: boolean) => void, signal: AbortSignal) =>
  matchMedia(UPRIGHT).addEventListener('change', ({ matches: isUpright }) => onTurn(isUpright), { signal })

/** Opened from the home screen, so there are no bars to hide. An iPhone does not always tell it to the styles, but has its own flag. */
export const isInstalled = () =>
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** The address bar takes a quarter of a phone on its side. False: this browser cannot hide it, there FullScreenButton.tsx helps. */
export const fillPhoneScreen = async () => {
  if (!isPhone() || document.fullscreenElement) return true
  if (!document.fullscreenEnabled) return false
  try {
    await document.documentElement.requestFullscreen()
    return true
  }
  catch {
    return false
  }
}

/** Android turns the picture by itself, which also helps where the game is locked on its side. An iPhone leaves it to the player. */
export const holdUpright = async () => {
  if (!isPhone()) return
  await fillPhoneScreen()
  try {
    await (screen.orientation as { lock?: (side: string) => Promise<void> }).lock?.('portrait')
  }
  catch {
    // The window asks to turn the phone.
  }
}

export const releaseUpright = () => {
  if (!isPhone()) return
  try {
    screen.orientation.unlock()
  }
  catch {
    // An iPhone refuses this too.
  }
}
