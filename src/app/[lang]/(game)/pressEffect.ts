const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The thumb covers the button, so the ring runs out from under it. Not a CSS :active, a quick tap is too short for it. */
export const showPress = (button: HTMLElement) => {
  if (isCalm()) return
  button.animate({ scale: [1, 0.8, 1.1, 1], offset: [0, 0.3, 0.7, 1] }, { duration: 280, easing: 'ease-out' })
  button.querySelector('[data-ring]')?.animate({ scale: [1, 1.7], opacity: [1, 0] }, { duration: 380, easing: 'ease-out' })
}

/** The tap is noticed, but the skill is not ready. */
export const showRefusal = (button: HTMLElement) => {
  if (isCalm()) return
  button.animate({ translate: ['0', '-6px', '6px', '-4px', '0'] }, { duration: 220 })
}
