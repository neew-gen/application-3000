/** A ref instead of autoFocus: the button is at the bottom of a long window, and autoFocus would scroll down to it. */
export const focusInPlace = (button: HTMLButtonElement | null) => button?.focus({ preventScroll: true })
