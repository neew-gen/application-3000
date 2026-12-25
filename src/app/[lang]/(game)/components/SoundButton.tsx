'use client'
import { useSyncExternalStore } from 'react'
import type { TPageTexts } from '@/i18n/ru'
import { KeyHint } from '@/components/KeyHint'
import { isSoundOn, savedSound, toggleSound } from '../engine/sound'

interface IProps { texts: TPageTexts }

export function SoundButton({ texts }: IProps) {
  const isOn = useSyncExternalStore(savedSound.subscribe, isSoundOn, () => true)
  const label = isOn ? texts.soundOn : texts.soundOff
  return (
    <button
      type="button" role="switch" aria-checked={isOn} aria-label={label} title={label} onClick={toggleSound} data-hotkey="KeyM"
      className="relative grid size-12 shrink-0 place-items-center rounded-xl border-4 border-ink bg-white hover:bg-highlight"
    >
      <svg viewBox="0 0 24 24" className="size-7 fill-none stroke-ink stroke-[2.5]" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9.5v5h4l5 4v-13l-5 4Z" className="fill-ink" />
        <path d={isOn ? 'M15.5 9q2.5 3 0 6M18.5 6.5q4.5 5.5 0 11' : 'M16 9.5l5 5m0-5l-5 5'} className={isOn ? '' : 'stroke-alarm'} />
      </svg>
      <KeyHint hotkey="KeyM" className="absolute -right-2 -bottom-2 bg-white" />
    </button>
  )
}
