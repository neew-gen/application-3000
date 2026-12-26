import type { TGameTexts, TPageTexts } from '@/i18n/ru'
import type { ITouchControls } from '../engine/start'
import { Joystick } from './Joystick'
import { showPress } from '../pressEffect'
import { PressRing } from './PressRing'
import { SkillButton } from './SkillButton'

interface IProps { touch: ITouchControls, texts: TPageTexts, skillNames: TGameTexts['skills'] }

export function TouchControls({ touch, texts, skillNames }: IProps) {
  const jump = ({ currentTarget }: React.PointerEvent<HTMLButtonElement>) => {
    showPress(currentTarget)
    touch.jump()
  }
  return (
    <div className="whole-screen touch-none">
      <Joystick touch={touch} />
      <SkillButton touch={touch} skillKey="Q" names={skillNames} className="right-37 bottom-4" />
      <SkillButton touch={touch} skillKey="E" names={skillNames} className="right-28 bottom-26" />
      <button
        type="button" onPointerDown={jump}
        className="absolute right-6 bottom-5 grid size-28 touch-none place-items-center rounded-full border-5 border-ink bg-menu font-game text-base opacity-75 active:opacity-100"
      >
        <PressRing />
        {texts.jump}
      </button>
      <button
        type="button" aria-label={texts.pause} onClick={touch.pause}
        className="absolute top-[14%] right-5 flex size-12 items-center justify-center gap-1.5 rounded-xl border-4 border-ink bg-white opacity-75 active:opacity-100"
      >
        <span className="h-5 w-1.5 bg-ink" /><span className="h-5 w-1.5 bg-ink" />
      </button>
    </div>
  )
}
