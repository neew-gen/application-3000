import { Select } from '@/components/Select'

interface IProps<Name extends string | number> {
  label: string
  names: readonly Name[]
  titles: Record<Name, string>
  chosen: Name
  hotkey: string
  onChoose: (name: Name) => void
}

export function Filter<Name extends string | number>({ label, names, titles, chosen, hotkey, onChoose }: IProps<Name>) {
  return (
    <div className="min-w-0">
      <p aria-hidden className="mb-1 text-sm font-bold short:mb-0.5 short:text-xs">{label}</p>
      <Select
        look="small" label={label} hotkey={hotkey} options={names.map(name => titles[name])} value={titles[chosen]}
        onChange={title => onChoose(names.find(name => titles[name] === title)!)}
      />
    </div>
  )
}
