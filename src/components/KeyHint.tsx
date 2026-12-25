interface IProps { hotkey: string, className?: string }

/** The key that presses the button. Named by its place on the keyboard, so it works in any language: KeyL, Digit1, Escape. */
export function KeyHint({ hotkey, className = 'ml-2' }: IProps) {
  const name = hotkey === 'Escape' ? 'Esc' : hotkey.replace(/^(Key|Digit)/, '')
  return (
    <kbd aria-hidden className={`inline-block rounded-md border-2 border-current px-1 align-middle font-sans text-xs leading-[1.4] font-bold phone:hidden ${className}`}>
      {name}
    </kbd>
  )
}
