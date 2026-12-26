import { fill } from '../../../../i18n/fill.ts'

/** Up to a minute like in one game, 30.5 s, then 12 min 5 s. */
export const longTime = (seconds: number, secondsText: string, minutesText: string) => {
  if (seconds < 60) return fill(secondsText, { n: seconds.toFixed(1) })
  const whole = Math.round(seconds)
  return fill(minutesText, { minutes: Math.floor(whole / 60), seconds: whole % 60 })
}
