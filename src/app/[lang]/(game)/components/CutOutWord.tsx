interface IProps { word: string, width: string }

const LETTER_WIDTH = 0.8
const TILTS = ['-rotate-4', 'rotate-3 translate-y-1', '-rotate-2 -translate-y-1', 'rotate-4', '-rotate-3 translate-y-1', 'rotate-2 -translate-y-0.5']

/** A word cut out of paper letter by letter. The width is any CSS length, the letters fill it. */
export function CutOutWord({ word, width }: IProps) {
  return (
    <span
      className="block font-game leading-none whitespace-nowrap text-white uppercase drop-shadow-[0.04em_0.07em_0_var(--color-ink)] [-webkit-text-stroke:0.16em_var(--color-ink)] [paint-order:stroke_fill]"
      style={{ fontSize: `calc(${width} / ${word.length * LETTER_WIDTH})` }}
    >
      {[...word].map((letter, i) => <span key={i} className={`inline-block ${TILTS[i % TILTS.length]}`}>{letter}</span>)}
    </span>
  )
}
