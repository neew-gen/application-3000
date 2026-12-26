import { KeyHint } from '@/components/KeyHint'

interface IProps { children: string, isChecked: boolean, hotkey?: string, onClick: () => void }

/** A button and not an input: the arrows of the menu do not walk out of an input. */
export function Checkbox({ children, isChecked, hotkey, onClick }: IProps) {
  return (
    <button
      type="button" role="checkbox" aria-checked={isChecked} data-hotkey={hotkey} onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-lg font-bold -outline-offset-4 hover:bg-highlight"
    >
      <svg
        viewBox="0 0 24 24" aria-hidden strokeLinecap="round" strokeLinejoin="round"
        className="size-8 shrink-0 rounded-lg border-4 border-ink bg-white fill-none stroke-ink stroke-4"
      >
        {isChecked && <path d="m5 12.5 5 5L19 7" />}
      </svg>
      {children}
      {hotkey && <KeyHint hotkey={hotkey} className="ml-auto" />}
    </button>
  )
}
