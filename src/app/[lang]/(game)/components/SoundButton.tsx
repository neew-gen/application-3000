'use client'
import { useId, useRef, useSyncExternalStore } from 'react'
import type { TPageTexts } from '@/i18n/ru'
import { Checkbox } from './Checkbox'
import { areVoicesOn, isSoundOn, savedSound, savedVoices, toggleSound, toggleVoices } from '../engine/sound'

/** In pixels, from the button and from the edge of the screen. */
const GAP = 10

interface IProps { texts: TPageTexts }

export function SoundButton({ texts }: IProps) {
  const listId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const isOn = useSyncExternalStore(savedSound.subscribe, isSoundOn, () => true)
  const isQuiet = !useSyncExternalStore(savedVoices.subscribe, areVoicesOn, () => false)
  const label = isOn ? texts.soundOn : texts.soundOff

  /** Under the button in the corner of the menu, over the button at the bottom of the pause. */
  const placeList = () => {
    const button = buttonRef.current!.getBoundingClientRect()
    const list = listRef.current!
    const isRoomBelow = button.bottom + list.offsetHeight + 2 * GAP <= window.innerHeight
    list.style.left = `${Math.min(button.left, window.innerWidth - list.offsetWidth - GAP)}px`
    list.style.top = `${isRoomBelow ? button.bottom + GAP : button.top - list.offsetHeight - GAP}px`
    list.querySelector('button')!.focus({ preventScroll: true })
  }

  return <>
    <button
      ref={buttonRef} type="button" popoverTarget={listId} aria-label={label} title={label}
      className="grid size-12 shrink-0 place-items-center rounded-xl border-4 border-ink bg-white hover:bg-highlight"
    >
      <svg viewBox="0 0 24 24" className="size-7 fill-none stroke-ink stroke-[2.5]" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9.5v5h4l5 4v-13l-5 4Z" className="fill-ink" />
        <path d={isOn ? 'M15.5 9q2.5 3 0 6M18.5 6.5q4.5 5.5 0 11' : 'M16 9.5l5 5m0-5l-5 5'} className={isOn ? '' : 'stroke-alarm'} />
      </svg>
    </button>
    <div
      ref={listRef} id={listId} popover="auto" role="group" aria-label={texts.sound}
      // The size is known only after the list is shown, and it must be in its place before it is drawn.
      onBeforeToggle={({ newState }) => newState === 'open' && requestAnimationFrame(placeList)}
      className={`
        fixed inset-auto w-max rounded-2xl border-5 border-ink bg-white px-0 py-1.5 font-sans text-ink
        shadow-[0_6px_0_var(--color-ink)] backdrop:bg-transparent phone:portrait:hidden
      `}
    >
      <Checkbox isChecked={isOn} hotkey="KeyM" onClick={toggleSound}>{texts.sound}</Checkbox>
      <Checkbox isChecked={isQuiet} onClick={toggleVoices}>{texts.noYelling}</Checkbox>
    </div>
  </>
}
