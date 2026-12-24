interface IProps { children: React.ReactNode, as?: 'main' | 'section', wide?: boolean, className?: string, label?: string }

export function ModalWindow({ children, as: Card = 'section', wide = false, className = 'grid', label }: IProps) {
  return (
    <div className={`fixed inset-0 place-items-center-safe overflow-auto bg-ink/55 p-6 ${className}`}>
      <Card role={label ? 'dialog' : undefined} aria-label={label} className={`w-full rounded-2xl border-5 border-t-16 border-ink border-t-brand bg-white p-5 sm:p-8 ${wide ? 'max-w-235' : 'max-w-140'}`}>
        {children}
      </Card>
    </div>
  )
}
