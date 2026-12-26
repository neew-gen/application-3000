import { useId, useRef, useState } from 'react'
import { KeyHint } from './KeyHint'

/** In pixels. A lower screen is a phone on its side, as `short` in the styles: the list becomes a window in the middle. */
const LOW_SCREEN = 500
const EDGE = 8
const HIGHEST = 400

const LOOKS = {
  big: 'gap-3 rounded-2xl border-5 bg-highlight px-5 py-3 font-game text-2xl short:py-1.5 short:text-xl',
  small: 'gap-2 rounded-xl border-4 bg-white px-3.5 py-2 text-lg font-bold hover:bg-highlight short:gap-1 short:px-2 short:py-1.5 short:text-sm',
}

interface IProps {
  options: string[]
  value: string
  onChange: (value: string) => void
  /** Only inside a form. */
  name?: string
  label: string
  describedBy?: string
  look?: keyof typeof LOOKS
  hotkey?: string
  listClassName?: string
}

/** The list of the browser looks different everywhere. This one is a popover: above all windows, a click past it or Escape closes it. */
export function Select({ options, value, onChange, name, label, describedBy, look = 'big', hotkey, listClassName = '' }: IProps) {
  const listId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const rowsRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)

  /** The last row is cut in half: there is more to scroll. */
  const placeList = () => {
    const field = buttonRef.current!.getBoundingClientRect()
    const list = listRef.current!
    const rows = rowsRef.current!
    const screenHeight = window.innerHeight
    const room = screenHeight <= LOW_SCREEN ? screenHeight - 2 * EDGE : Math.min(HIGHEST, screenHeight - field.bottom - 2 * EDGE)
    const rowHeight = rows.querySelector('button')!.offsetHeight
    const frame = list.offsetHeight - rows.offsetHeight
    rows.style.maxHeight = `${(Math.floor((room - frame) / rowHeight - 0.5) + 0.5) * rowHeight}px`
    list.style.setProperty('--left', `${field.left}px`)
    list.style.setProperty('--top', `${field.bottom + EDGE}px`)
    list.style.setProperty('--width', `${field.width}px`)
    // Two rows above the chosen one, the first of them whole.
    rows.scrollTop = (options.indexOf(value) - 2) * rowHeight
    list.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true })
  }

  const choose = (option: string) => {
    onChange(option)
    listRef.current!.hidePopover()
  }

  return (
    <div className="min-w-0 grow">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={buttonRef} type="button" role="combobox" popoverTarget={listId} aria-controls={listId} aria-expanded={isOpen}
        aria-haspopup="listbox" aria-label={label} aria-describedby={describedBy} data-hotkey={hotkey}
        className={`flex w-full items-center border-ink text-left ${LOOKS[look]}`}
      >
        <span className="min-w-0 grow truncate">{value}</span>
        {hotkey && <KeyHint hotkey={hotkey} className="shrink-0" />}
        <svg
          viewBox="0 0 20 12" aria-hidden strokeLinecap="round" strokeLinejoin="round"
          className={`shrink-0 ${look === 'small' ? 'w-5 short:w-3.5' : 'w-5'} fill-none stroke-ink stroke-4 transition-[rotate] duration-100 ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="m2 2 8 8 8-8" />
        </svg>
      </button>
      <div
        ref={listRef} id={listId} popover="auto" role="listbox" aria-label={label}
        // The size is known only after the list is shown, and it must be in its place before it is drawn.
        onBeforeToggle={({ newState }) => newState === 'open' && requestAnimationFrame(placeList)}
        onToggle={({ newState }) => setIsOpen(newState === 'open')}
        className={`
          fixed inset-auto top-(--top) left-(--left) w-(--width) rounded-2xl border-5 border-ink bg-white px-0 py-2 text-ink
          shadow-[0_6px_0_var(--color-ink)] backdrop:bg-transparent ${listClassName}
          short:inset-0 short:m-auto short:h-fit short:w-[calc(100%-16px)] short:max-w-140 short:pt-0 short:backdrop:bg-ink/55
        `}
      >
        <p aria-hidden className="hidden rounded-t-[11px] border-b-5 border-ink bg-menu px-5 py-2 font-game text-xl short:block">{label}</p>
        {/* Chrome draws a black strip on the page when the scrolled part itself has round corners. */}
        <div ref={rowsRef} className="snap-y snap-mandatory overflow-auto overscroll-contain">
          {options.map(option => (
            <button
              key={option} type="button" role="option" aria-selected={option === value} onClick={() => choose(option)}
              className="block w-full truncate border-quiet-dark not-last:border-b-2 snap-start px-5 py-2.5 text-left text-lg font-bold -outline-offset-4 hover:bg-highlight aria-selected:bg-menu short:aria-selected:bg-highlight"
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
