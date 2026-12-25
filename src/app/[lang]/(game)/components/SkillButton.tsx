import { useEffect, useRef, useState } from 'react'
import type { TGameTexts } from '@/i18n/ru'
import type { TSkillKey, TSkillName } from '../engine/arena/Skills'
import type { ITouchControls } from '../engine/start'

const COLORS: Record<TSkillName, string> = { spam: 'var(--color-alarm)', direct: 'var(--color-alarm)', sick: 'var(--color-focus)', move: 'var(--color-focus)' }

interface IProps { touch: ITouchControls, skillKey: TSkillKey, names: TGameTexts['skills'], className: string }

export function SkillButton({ touch, skillKey, names, className }: IProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [name, setName] = useState(() => touch.skillState(skillKey).name)

  // The readiness changes every frame, so it goes straight to the style and React does not render for it.
  useEffect(() => {
    let frame = 0
    const redraw = () => {
      const state = touch.skillState(skillKey)
      buttonRef.current?.style.setProperty('--ready', `${state.readyShare * 100}%`)
      setName(state.name)
      frame = requestAnimationFrame(redraw)
    }
    redraw()
    return () => cancelAnimationFrame(frame)
  }, [touch, skillKey])

  return (
    <button
      ref={buttonRef} type="button" onPointerDown={() => touch.useSkill(skillKey)}
      className={`absolute grid size-19 touch-none place-items-center rounded-full border-4 border-ink text-center text-[11px] leading-tight font-bold text-white ${className}`}
      style={{ background: `conic-gradient(${COLORS[name]} var(--ready), var(--color-muted) 0)` }}
    >
      {names[name]}
    </button>
  )
}
