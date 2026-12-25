import { useActionState } from 'react'
import type { TPageTexts } from '@/i18n/ru'
import { Button } from '@/components/Button'
import { ModalWindow } from '@/components/ModalWindow'
import { takeNickname, type TNicknameStatus } from '@/lib/database'
import { savedNickname } from '../nickname'

interface IProps { texts: TPageTexts, onPlay: () => void }
interface IFormState { nickname: string, problem?: Exclude<TNicknameStatus, 'saved'> | 'failed' }

export function NicknameWindow({ texts, onPlay }: IProps) {
  const [{ nickname, problem }, submitNickname, isChecking] = useActionState(async (_: IFormState, form: FormData): Promise<IFormState> => {
    const wanted = String(form.get('nickname'))
    try {
      const answer = await takeNickname(wanted)
      if (answer.status !== 'saved') return { nickname: wanted, problem: answer.status }
      savedNickname.save(answer.nickname)
      onPlay()
      return { nickname: answer.nickname }
    }
    catch {
      return { nickname: wanted, problem: 'failed' }
    }
  }, { nickname: '' })
  const message = problem && { taken: texts.nicknameTaken, invalid: texts.nicknameRules, failed: texts.nicknameFailed }[problem]

  return (
    <ModalWindow title={texts.nicknameTitle}>
      <p id="nickname-note" className="mb-5 text-lg leading-[1.45] short:mb-3 short:text-base">{texts.nicknameNote}</p>
      <form action={submitNickname}>
        <input
          name="nickname" aria-label={texts.nickname} aria-describedby="nickname-note nickname-problem" aria-invalid={Boolean(problem)}
          defaultValue={nickname} key={nickname} required minLength={2} maxLength={16} autoFocus autoComplete="nickname" spellCheck={false}
          className="w-full rounded-2xl border-5 border-ink bg-highlight px-5 py-4 font-game text-2xl short:py-2 select-text"
        />
        <p id="nickname-problem" role="alert" className="mt-2 min-h-6 text-alarm-dark">{message}</p>
        <div className="mt-4 flex short:mt-1 flex-wrap justify-end gap-3">
          {problem === 'failed' && <Button look="quiet" onClick={onPlay}>{texts.playWithoutNickname}</Button>}
          <Button type="submit" hotkey="Enter" disabled={isChecking}>{texts.nicknameSave}</Button>
        </div>
      </form>
    </ModalWindow>
  )
}
