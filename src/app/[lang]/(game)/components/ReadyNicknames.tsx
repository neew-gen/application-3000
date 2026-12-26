import { useState } from 'react'
import type { TPageTexts } from '@/i18n/ru'
import { KeyHint } from '@/components/KeyHint'
import { Select } from '@/components/Select'

interface IProps { texts: TPageTexts, initial: string }

export function ReadyNicknames({ texts, initial }: IProps) {
  const nicknames = texts.readyNicknames
  const [chosen, setChosen] = useState(initial)

  const chooseRandom = () => {
    // Never the same one twice in a row.
    const step = 1 + Math.floor(Math.random() * (nicknames.length - 1))
    setChosen(nicknames[(nicknames.indexOf(chosen) + step) % nicknames.length])
  }

  return (
    <div className="flex gap-3">
      <Select
        name="nickname" label={texts.nickname} describedBy="nickname-note nickname-problem"
        options={nicknames} value={chosen} listClassName="phone:portrait:hidden" onChange={setChosen}
      />
      <button
        type="button" aria-label={texts.randomNickname} title={texts.randomNickname} onClick={chooseRandom} data-hotkey="KeyR"
        className="relative grid w-17 shrink-0 place-items-center rounded-2xl border-5 border-ink bg-white transition-[rotate] duration-100 hover:bg-highlight active:rotate-12 short:w-14"
      >
        <svg viewBox="0 0 24 24" className="size-9 fill-none stroke-ink stroke-[2.5] short:size-7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" className="stroke-[3.5]" />
        </svg>
        <KeyHint hotkey="KeyR" className="absolute -right-2 -bottom-2 bg-white" />
      </button>
    </div>
  )
}
