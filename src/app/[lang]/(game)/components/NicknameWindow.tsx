import { useActionState, useState } from 'react'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import { takeNickname, type TNicknameStatus } from '@/lib/database'
import { ReadyNicknames } from './ReadyNicknames'
import { savedNickname } from '../nickname'
import { holdUpright, releaseUpright } from '../phone'

interface IProps { texts: TPageTexts, current?: string, onDone: () => void }
interface IFormState { isOwn?: boolean, nickname?: string, problem?: Exclude<TNicknameStatus, 'saved'> | 'failed' }

const problemText = (texts: TPageTexts, problem: IFormState['problem'], isChange: boolean) => problem && {
  taken: texts.nicknameTaken,
  invalid: texts.nicknameRules,
  too_soon: texts.nicknameTooSoon,
  failed: isChange ? texts.nicknameNotChanged : texts.nicknameFailed,
}[problem]

/** A change has one button more, still in one row. */
const layoutOf = (isOwn: boolean, isChange: boolean) =>
  `grid ${isOwn ? 'z-4 phone:portrait:items-start phone:portrait:bg-sky' : ''} ${isChange ? '[&>section]:max-w-175' : ''}`

/** Without the number the game has added. */
const readyNicknameOf = (texts: TPageTexts, nickname = '') =>
  texts.readyNicknames.find(ready => nickname === ready || nickname.startsWith(`${ready} `)) ?? texts.readyNicknames[0]

/** With the current nickname it changes it, without one a round follows. */
export function NicknameWindow({ texts, current, onDone }: IProps) {
  const [isOwn, setIsOwn] = useState(false)
  const finish = () => {
    releaseUpright()
    onDone()
  }
  const [answered, submitNickname, isChecking] = useActionState(async (_: IFormState, form: FormData): Promise<IFormState> => {
    const wanted = String(form.get('nickname'))
    const answer = await takeNickname(wanted, !isOwn).catch(() => ({ status: 'failed' as const, nickname: wanted }))
    if (answer.status !== 'saved') return { isOwn, nickname: wanted, problem: answer.status }
    savedNickname.save(answer.nickname)
    finish()
    return {}
  }, {})
  // An answer about a nickname from the list says nothing about an own one.
  const { nickname, problem }: IFormState = answered.isOwn === isOwn ? answered : {}
  // The keyboard leaves nothing of a phone on its side.
  const whileTyping = isOwn ? 'phone:short:hidden' : ''

  const typeOwn = () => {
    setIsOwn(true)
    void holdUpright()
  }
  const pickReady = () => {
    setIsOwn(false)
    releaseUpright()
  }

  return (
    <ModalWindow title={texts.nicknameTitle} className={layoutOf(isOwn, !!current)}>
      <form action={submitNickname}>
        {isOwn && <p className="mb-4 hidden text-lg leading-[1.45] phone:short:block">{texts.turnToType}</p>}
        <div className={whileTyping}>
          <p id="nickname-note" className="mb-5 text-lg leading-[1.45] short:mb-3 short:text-base">{texts.nicknameNote}</p>
          {isOwn
            ? (
                <input
                  name="nickname" aria-label={texts.nickname} aria-describedby="nickname-note nickname-problem" aria-invalid={Boolean(problem)}
                  defaultValue={nickname} key={nickname} required minLength={2} maxLength={16} autoFocus autoComplete="nickname"
                  spellCheck={false}
                  className="w-full rounded-2xl border-5 border-ink bg-highlight px-5 py-4 font-game text-2xl short:py-2 select-text"
                />
              )
            : <ReadyNicknames key={nickname} texts={texts} initial={nickname ?? readyNicknameOf(texts, current)} />}
          <p id="nickname-problem" role="alert" className="mt-2 min-h-6 text-alarm-dark">{problemText(texts, problem, !!current)}</p>
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-3 short:mt-1">
          {current && <Button look="quiet" hotkey="Escape" onClick={finish}>{texts.cancel}</Button>}
          {!current && problem === 'failed' && <Button look="quiet" className={whileTyping} onClick={finish}>{texts.playWithoutNickname}</Button>}
          {isOwn
            ? <Button look="quiet" onClick={pickReady}>{texts.pickNickname}</Button>
            : <Button look="quiet" hotkey="KeyN" onClick={typeOwn}>{texts.ownNickname}</Button>}
          <Button type="submit" hotkey="Enter" className={whileTyping} disabled={isChecking}>{current ? texts.save : texts.nicknameSave}</Button>
        </div>
      </form>
    </ModalWindow>
  )
}
