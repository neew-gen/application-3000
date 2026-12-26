import { makeSavedValue } from '../savedValue.ts'

export const savedSound = makeSavedValue('sound')
export const isSoundOn = () => savedSound.read() !== 'off'
export const savedVoices = makeSavedValue('voices')
/** Funny for a round or two, then annoying: a new player hears no voices until asks for them. */
export const areVoicesOn = () => savedVoices.read() === 'on'

let context: AudioContext | undefined
let activeVoices = 0

export const toggleSound = () => savedSound.save(isSoundOn() ? 'off' : 'on')
export const toggleVoices = () => savedVoices.save(areVoicesOn() ? 'off' : 'on')

/** Saved with every round to see how many players want the voices. */
export const soundMode = () => {
  if (!isSoundOn()) return 'off'
  return areVoicesOn() ? 'all' : 'no_voices'
}

/** Browsers allow sound only after a click, so the start button calls this. */
export const unlockSound = () => {
  // A browser driven by a test plays in the background: nobody should hear it.
  if (navigator.webdriver) return
  if (!context) {
    context = new AudioContext()
    void loadVoices(context)
  }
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

const VOICES = {
  applicant: ['man-1', 'man-2', 'man-3', 'woman-1', 'woman-2'],
  hr: ['hr-1', 'hr-2', 'hr-3'],
  fury: ['fury-1', 'fury-2'],
}
const LOUDNESS = { applicant: 0.35, hr: 0.45, fury: 0.6 }
const MAX_VOICES = 3

const recordings = new Map<string, AudioBuffer>()
let lastRecording = ''

/** A game without voices is still a game, so a recording that did not load is just not heard. */
const loadVoices = (output: AudioContext) => Promise.allSettled(Object.values(VOICES).flat().map(async name => {
  const response = await fetch(`/sounds/${name}.mp3`)
  const bytes = await response.arrayBuffer()
  const recording = await output.decodeAudioData(bytes)
  recordings.set(name, recording)
}))

const pickRecording = (who: keyof typeof VOICES) => {
  const names = VOICES[who].filter(name => name !== lastRecording)
  lastRecording = names[Math.floor(Math.random() * names.length)]
  return recordings.get(lastRecording)
}

interface IVoice { who: keyof typeof VOICES, speed: number, volume?: number }

/** Nobody says words, everybody only moans. The faster the recording, the higher the voice. */
export const moan = ({ who, speed, volume = 1 }: IVoice) => {
  if (!context || soundMode() !== 'all' || volume < 0.05 || (who !== 'fury' && activeVoices >= MAX_VOICES)) return
  const recording = pickRecording(who)
  if (!recording) return
  const voice = context.createBufferSource()
  voice.buffer = recording
  voice.playbackRate.value = speed
  connectGain(voice, context).gain.value = volume * LOUDNESS[who]
  activeVoices++
  voice.onended = () => {
    activeVoices--
  }
  voice.start()
}
