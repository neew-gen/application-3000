interface IProps { children: string, className?: string }

/** The same stamp the HR puts on the applications. */
export function Stamp({ children, className = '' }: IProps) {
  return (
    <span className={`block w-fit -rotate-5 rounded-lg border-6 border-alarm bg-white px-5 py-2 font-game leading-none whitespace-nowrap text-alarm ${className}`}>
      {children}
    </span>
  )
}
