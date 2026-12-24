let context: AudioContext | undefined
let muted = false
let voices = 0

export const toggleSound = () => (muted = !muted)
/** Browsers allow sound only after a click, so the start button calls this. */
export const unlockSound = () => { context ??= new AudioContext(); void context.resume() }

const beep = (from: number, to: number, seconds: number, type: OscillatorType, volume: number) => {
  if (muted || !context) return
  const wave = context.createOscillator(), gain = context.createGain(), now = context.currentTime
  wave.type = type
  wave.frequency.setValueAtTime(from, now)
  wave.frequency.exponentialRampToValueAtTime(to, now + seconds)
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds)
  wave.connect(gain).connect(context.destination)
  wave.start(now)
  wave.stop(now + seconds)
}
export const sounds = {
  jump: () => beep(260, 520, 0.12, 'triangle', 0.08),
  shot: () => beep(620, 340, 0.07, 'square', 0.025),
  hit: () => beep(180, 90, 0.12, 'sawtooth', 0.06),
  crumple: () => beep(300, 50, 0.4, 'sawtooth', 0.08),
  clash: () => beep(900, 260, 0.09, 'triangle', 0.09),
  win: () => beep(400, 1200, 0.18, 'triangle', 0.1),
  teleport: () => beep(1400, 200, 0.22, 'sine', 0.1),
  offer: () => { beep(520, 1040, 0.16, 'triangle', 0.12); setTimeout(() => beep(780, 1560, 0.2, 'triangle', 0.1), 110) },
  siren: () => beep(500, 900, 0.45, 'square', 0.035),
}

/** The two loudest tones of each Russian vowel: enough for the ear to hear a mouth. */
const VOWELS: Record<string, [number, number]> = {
  а: [800, 1300], я: [750, 1500], о: [500, 850], ё: [480, 1000], у: [320, 700], ю: [320, 900], е: [480, 1900], э: [560, 1750], и: [300, 2250], ы: [340, 1600],
}
export const syllables = (text: string) => [...text.toLowerCase()].filter(letter => letter in VOWELS)

/** Cartoon gibberish: only the vowels of the phrase, each sung by a buzzing throat. */
export const babble = (text: string, { pitch, volume = 1, angry = false }: { pitch: number, volume?: number, angry?: boolean }, output: BaseAudioContext | undefined = muted ? undefined : context) => {
  const vowels = syllables(text).slice(0, 12)
  if (!output || !vowels.length || volume < 0.05 || (voices >= 3 && !angry)) return
  const step = angry ? 0.15 : 0.095, start = output.currentTime + 0.01, end = start + vowels.length * step + 0.05
  const throat = output.createOscillator(), loudness = output.createGain(), total = output.createGain()
  throat.type = 'sawtooth'
  total.gain.value = volume * (angry ? 0.9 : 0.5)
  const mouths = [0, 1].map(i => {
    const filter = output.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 5 + i * 3
    throat.connect(filter).connect(loudness)
    return filter
  })
  loudness.gain.setValueAtTime(0, start)
  vowels.forEach((vowel, i) => {
    const at = start + i * step, melody = angry ? 1 + i * 0.05 : 0.88 + Math.random() * 0.35
    throat.frequency.setValueAtTime(pitch * melody * 1.12, at)
    throat.frequency.exponentialRampToValueAtTime(pitch * melody * (i === vowels.length - 1 ? 0.7 : 0.95), at + step)
    mouths.forEach((filter, j) => filter.frequency.setTargetAtTime(VOWELS[vowel][j], at, 0.012))
    // The short silence between vowels plays the part of a consonant.
    loudness.gain.setTargetAtTime(1, at, 0.008)
    loudness.gain.setTargetAtTime(0.05, at + step * 0.72, 0.01)
  })
  if (angry) {
    const growl = output.createOscillator(), depth = output.createGain()
    growl.frequency.value = 34
    depth.gain.value = pitch * 0.25
    growl.connect(depth).connect(throat.frequency)
    growl.start(start)
    growl.stop(end)
  }
  loudness.connect(total).connect(output.destination)
  voices++
  throat.onended = () => { voices-- }
  throat.start(start)
  throat.stop(end)
}
