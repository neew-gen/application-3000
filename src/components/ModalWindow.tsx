const BANDS = { yellow: 'bg-menu text-ink', red: 'bg-alarm text-white' }

interface IProps {
  children: React.ReactNode
  as?: 'main' | 'section'
  title?: string
  band?: keyof typeof BANDS
  wide?: boolean
  /** Appears by itself in the middle of a fight. */
  interruptsFight?: boolean
  /** Lies over the right end of the title, a long title goes around it. */
  sticker?: React.ReactNode
  className?: string
}

export function ModalWindow({
  children, as: Card = 'section', title, band = 'yellow', wide = false, interruptsFight, sticker, className = 'grid',
}: IProps) {
  return (
    <div className={`whole-screen z-2 place-items-center-safe overflow-auto bg-ink/55 p-6 short:p-2 ${className}`}>
      <Card
        role={title ? 'dialog' : undefined} aria-label={title} data-interrupts-fight={interruptsFight}
        className={`relative w-full animate-appear rounded-3xl border-5 border-ink bg-white shadow-[0_10px_0_var(--color-ink)] ${wide ? 'max-w-235' : 'max-w-140'}`}
      >
        <div className={`min-h-5 rounded-t-[18px] border-b-5 border-ink ${BANDS[band]}`}>
          {sticker}
          {title && <h2 className="px-5 py-4 font-game text-2xl leading-[1.15] sm:px-8 sm:text-3xl short:py-2 short:text-xl">{title}</h2>}
        </div>
        <div className="p-5 sm:px-8 sm:py-6 short:px-5 short:py-3">{children}</div>
      </Card>
    </div>
  )
}
