import { Button } from '@/components/Button'

interface IProps<Name extends string | number> {
  label: string
  names: readonly Name[]
  titles: Record<Name, React.ReactNode>
  chosen: Name
  /** The number key of the first button, the others follow. */
  firstKey: number
  onChoose: (name: Name) => void
}

export function Choice<Name extends string | number>({ label, names, titles, chosen, firstKey, onChoose }: IProps<Name>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2 short:gap-1">
      {names.map((name, i) => (
        <Button
          key={name} look="tab" hotkey={`Digit${firstKey + i}`} aria-pressed={name === chosen} onClick={() => onChoose(name)}
        >
          {titles[name]}
        </Button>
      ))}
    </div>
  )
}
