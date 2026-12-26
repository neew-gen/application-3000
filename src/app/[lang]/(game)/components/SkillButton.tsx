import { useEffect, useRef, useState } from 'react'
import type { TGameTexts } from '@/i18n/ru'
import type { TSkillKey, TSkillName } from '../engine/arena/Skills'
import type { ITouchControls } from '../engine/start'
import { SKILL_STICKERS } from '../engine/stickers/skillStickers'
import { showPress, showRefusal } from '../pressEffect'
import { PressRing } from './PressRing'
import { Sticker } from './Sticker'

/** Whole steps: every change makes the phone paint the button again, and that at each frame costs more than the fight itself. */
const READY_STEPS = 50
const readyPercent = (share: number) => Math.floor(share * READY_STEPS) * 100 / READY_STEPS

const COLORS: Record<TSkillName, string> = { spam: 'var(--color-alarm)', direct: 'var(--color-alarm)', sick: 'var(--color-focus)', move: 'var(--color-focus)' }

interface IProps { touch: ITouchControls, skillKey: TSkillKey, names: TGameTexts['skills'], className: string }

export function SkillButton({ touch, skillKey, names, className }: IProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [name, setName] = useState(() => touch.skillState(skillKey).name)

  // The readiness changes often, so it goes straight to the style and React does not render for it.
  useEffect(() => {
    let frame = 0
    const redraw = () => {
      const state = touch.skillState(skillKey)
      buttonRef.current?.style.setProperty('--ready', `${readyPercent(state.readyShare)}%`)
      setName(state.name)
      frame = requestAnimationFrame(redraw)
    }
    redraw()
    return () => cancelAnimationFrame(frame)
  }, [touch, skillKey])

  const press = ({ currentTarget }: React.PointerEvent<HTMLButtonElement>) => {
    if (touch.skillState(skillKey).readyShare < 1) showRefusal(currentTarget)
    else showPress(currentTarget)
    touch.useSkill(skillKey)
  }

  return (
    <button
      ref={buttonRef} type="button" onPointerDown={press}
      className={`absolute grid size-19 touch-none place-items-center rounded-full border-4 border-ink ${className}`}
      style={{ background: `conic-gradient(${COLORS[name]} var(--ready), var(--color-muted) 0)` }}
    >
      <PressRing />
      <Sticker shapes={SKILL_STICKERS[name]} className="size-12" />
      <span className="absolute -top-2.5 rounded-md bg-ink px-1.5 py-0.5 text-[11px] leading-none font-bold whitespace-nowrap text-white">{names[name]}</span>
    </button>
  )
}
