/** No keyboard and no mouse. The same as the phone: variant in globals.css. */
const PHONE = '(pointer: coarse) and (not (any-pointer: fine))'

export const isPhone = () => matchMedia(PHONE).matches

/** The address bar takes a quarter of a phone on its side. No browser on iPhone can do it, there FullScreenButton.tsx helps. */
export const fillPhoneScreen = async () => {
  if (!isPhone() || document.fullscreenElement) return
  try {
    await document.documentElement.requestFullscreen()
  }
  catch {
    // The game works with the bar too.
  }
}
