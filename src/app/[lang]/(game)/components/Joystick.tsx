import { useRef } from 'react'
import type { ITouchControls } from '../engine/start'

const RADIUS = 56
const RUN_FROM = 0.3
const DROP_FROM = 0.65
/** Down is only almost straight down: a thumb that runs sideways slides lower without noticing. */
const DROP_STEEPNESS = 1.7

interface IProps { touch: ITouchControls }

/** Appears where the thumb lands. Sideways runs, down drops through a card. */
export function Joystick({ touch }: IProps) {
  const baseRef = useRef<HTMLDivElement>(null)
  const knobRef = useRef<HTMLDivElement>(null)
  const gestureRef = useRef<{ pointerId: number, x: number, y: number, isDown: boolean } | null>(null)

  const start = ({ pointerId, clientX: x, clientY: y, currentTarget }: React.PointerEvent) => {
    if (gestureRef.current) return
    currentTarget.setPointerCapture(pointerId)
    gestureRef.current = { pointerId, x, y, isDown: false }
    baseRef.current!.style.opacity = '1'
    baseRef.current!.style.translate = `${x - baseRef.current!.offsetLeft - RADIUS}px ${y - baseRef.current!.offsetTop - RADIUS}px`
  }

  const move = ({ pointerId, clientX, clientY }: React.PointerEvent) => {
    const gesture = gestureRef.current
    if (gesture?.pointerId !== pointerId) return
    const distanceX = clientX - gesture.x
    const distanceY = clientY - gesture.y
    const shrink = Math.min(1, RADIUS / Math.hypot(distanceX, distanceY)) / RADIUS
    const x = distanceX * shrink
    const y = distanceY * shrink
    knobRef.current!.style.translate = `${x * RADIUS}px ${y * RADIUS}px`

    const isDown = y > DROP_FROM && y > Math.abs(x) * DROP_STEEPNESS
    if (isDown && !gesture.isDown) touch.stopRising()
    gesture.isDown = isDown
    touch.change({ side: Math.abs(x) > RUN_FROM ? Math.sign(x) as 1 | -1 : 0, isDown })
  }

  const stop = ({ pointerId }: React.PointerEvent) => {
    if (gestureRef.current?.pointerId !== pointerId) return
    gestureRef.current = null
    baseRef.current!.style.opacity = ''
    baseRef.current!.style.translate = ''
    knobRef.current!.style.translate = ''
    touch.change({ side: 0, isDown: false })
  }

  return (
    <div
      data-testid="joystick" className="absolute inset-y-0 left-0 w-[45%] touch-none"
      onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
    >
      <div ref={baseRef} className="absolute bottom-6 left-8 grid size-28 place-items-center rounded-full border-4 border-ink/70 bg-white/45 opacity-75">
        <div ref={knobRef} className="size-14 rounded-full border-4 border-ink bg-menu" />
      </div>
    </div>
  )
}
