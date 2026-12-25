import { makeSavedValue } from '../savedValue.ts'

export const savedSound = makeSavedValue('sound')
export const isSoundOn = () => savedSound.read() !== 'off'

let context: AudioContext | undefined
let activeVoices = 0

export const toggleSound = () => savedSound.save(isSoundOn() ? 'off' : 'on')

/** Browsers allow sound only after a click, so the start button calls this. */
export const unlockSound = () => {
  // A browser driven by a test plays in the background: nobody should hear it.
  if (navigator.webdriver) return
  context ??= new AudioContext()
  void context.resume()
}

interface IBeep { from: number, to: number, seconds: number, wave: OscillatorType, volume: number }

const beep = ({ from, to, seconds, wave, volume }: IBeep) => {
  if (!isSoundOn() || !context) return
  const oscillator = context.createOscillator()
  const { gain } = connectGain(oscillator, context)
  const startAt = context.currentTime
  const endAt = startAt + seconds
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(from, startAt)
  oscillator.frequency.exponentialRampToValueAtTime(to, endAt)
  gain.setValueAtTime(volume, startAt)
  gain.exponentialRampToValueAtTime(0.001, endAt)
  oscillator.start(startAt)
  oscillator.stop(endAt)
}

const connectGain = (source: AudioNode, output: BaseAudioContext) => {
  const gainNode = output.createGain()
  source.connect(gainNode).connect(output.destination)
  return gainNode
}

export const sounds = {
  jump: () => beep({ from: 260, to: 520, seconds: 0.12, wave: 'triangle', volume: 0.08 }),
  shot: () => beep({ from: 620, to: 340, seconds: 0.07, wave: 'square', volume: 0.025 }),
  hit: () => beep({ from: 180, to: 90, seconds: 0.12, wave: 'sawtooth', volume: 0.06 }),
  crumple: () => beep({ from: 300, to: 50, seconds: 0.4, wave: 'sawtooth', volume: 0.08 }),
  clash: () => beep({ from: 900, to: 260, seconds: 0.09, wave: 'triangle', volume: 0.09 }),
  win: () => beep({ from: 400, to: 1200, seconds: 0.18, wave: 'triangle', volume: 0.1 }),
  teleport: () => beep({ from: 1400, to: 200, seconds: 0.22, wave: 'sine', volume: 0.1 }),
  offer: () => {
    beep({ from: 520, to: 1040, seconds: 0.16, wave: 'triangle', volume: 0.12 })
    setTimeout(() => beep({ from: 780, to: 1560, seconds: 0.2, wave: 'triangle', volume: 0.1 }), 110)
  },
  news: () => {
    beep({ from: 660, to: 700, seconds: 0.12, wave: 'square', volume: 0.04 })
    setTimeout(() => beep({ from: 880, to: 940, seconds: 0.18, wave: 'square', volume: 0.04 }), 130)
  },
  combo: () => [440, 660, 880, 1320].forEach((from, i) => {
    setTimeout(() => beep({ from, to: from * 1.5, seconds: 0.22, wave: 'triangle', volume: 0.13 }), i * 90)
  }),
  siren: () => beep({ from: 500, to: 900, seconds: 0.45, wave: 'square', volume: 0.035 }),
}

const VOWEL_FREQUENCIES: Record<string, [number, number]> = {
  а: [800, 1300],
  я: [750, 1500],
  о: [500, 850],
  ё: [480, 1000],
  у: [320, 700],
  ю: [320, 900],
  е: [480, 1900],
  э: [560, 1750],
  и: [300, 2250],
  ы: [340, 1600],
  a: [800, 1300],
  e: [480, 1900],
  i: [300, 2250],
  o: [500, 850],
  u: [320, 700],
  y: [340, 1600],
}
const MAX_VOWELS = 12
const MAX_VOICES = 3

const vowelsOf = (text: string) => [...text.toLowerCase()].filter(letter => letter in VOWEL_FREQUENCIES).slice(0, MAX_VOWELS)

const createVowelFilter = (output: BaseAudioContext, sharpness: number) => {
  const filter = output.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = sharpness
  return filter
}

interface IGrowl { voice: OscillatorNode, pitch: number, startAt: number, endAt: number }

const addGrowl = ({ voice, pitch, startAt, endAt }: IGrowl) => {
  const growl = voice.context.createOscillator()
  const growlDepth = voice.context.createGain()
  growl.frequency.value = 34
  growlDepth.gain.value = pitch * 0.25
  growl.connect(growlDepth).connect(voice.frequency)
  growl.start(startAt)
  growl.stop(endAt)
}

const canSpeak = (volume: number, isAngry: boolean) => !!isSoundOn() && volume >= 0.05 && (isAngry || activeVoices < MAX_VOICES)

interface IVoice { pitch: number, volume?: number, isAngry?: boolean }

export const babble = (text: string, { pitch, volume = 1, isAngry = false }: IVoice) => {
  const vowels = vowelsOf(text)
  if (!context || !vowels.length || !canSpeak(volume, isAngry)) return

  const vowelSeconds = isAngry ? 0.15 : 0.095
  const startAt = context.currentTime + 0.01
  const endAt = startAt + vowels.length * vowelSeconds + 0.05

  const voice = context.createOscillator()
  const syllableGain = context.createGain()
  const filters = [createVowelFilter(context, 5), createVowelFilter(context, 8)]
  voice.type = 'sawtooth'
  syllableGain.gain.setValueAtTime(0, startAt)
  for (const filter of filters) voice.connect(filter).connect(syllableGain)
  connectGain(syllableGain, context).gain.value = volume * (isAngry ? 0.9 : 0.5)

  vowels.forEach((vowel, index) => {
    const vowelAt = startAt + index * vowelSeconds
    const isLast = index === vowels.length - 1
    const vowelPitch = pitch * (isAngry ? 1 + index * 0.05 : 0.88 + Math.random() * 0.35)
    voice.frequency.setValueAtTime(vowelPitch * 1.12, vowelAt)
    voice.frequency.exponentialRampToValueAtTime(vowelPitch * (isLast ? 0.7 : 0.95), vowelAt + vowelSeconds)
    filters.forEach((filter, filterIndex) => {
      filter.frequency.setTargetAtTime(VOWEL_FREQUENCIES[vowel][filterIndex], vowelAt, 0.012)
    })
    syllableGain.gain.setTargetAtTime(1, vowelAt, 0.008)
    syllableGain.gain.setTargetAtTime(0.05, vowelAt + vowelSeconds * 0.72, 0.01)
  })
  if (isAngry) addGrowl({ voice, pitch, startAt, endAt })

  activeVoices++
  voice.onended = () => {
    activeVoices--
  }
  voice.start(startAt)
  voice.stop(endAt)
}
