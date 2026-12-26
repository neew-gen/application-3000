interface IProps { word: string, struck?: string, width: string }

const LETTER_WIDTH = 0.8
const TILTS = ['-rotate-4', 'rotate-3 translate-y-1', '-rotate-2 -translate-y-1', 'rotate-4', '-rotate-3 translate-y-1', 'rotate-2 -translate-y-0.5']

const cutOut = (word: string) => [...word].map((letter, i) => (
  <span key={i} className={`inline-block ${TILTS[i % TILTS.length]}`}>{letter}</span>
))

/** A word cut out of paper letter by letter, after a crossed out one if there is any. The width is any CSS length, the letters fill it. */
export function CutOutWord({ word, struck, width }: IProps) {
  const lettersCount = word.length + (struck ? struck.length + 1 : 0)
  return (
    <span
      className="block font-game leading-none whitespace-pre text-white uppercase drop-shadow-[0.04em_0.07em_0_var(--color-ink)] [-webkit-text-stroke:0.16em_var(--color-ink)] [paint-order:stroke_fill]"
      style={{ fontSize: `calc(${width} / ${lettersCount * LETTER_WIDTH})` }}
    >
      {struck && <>
        <s className="relative mr-[0.2em] inline-block text-quiet-dark no-underline">
          {cutOut(struck)}
          <span aria-hidden className="absolute inset-x-[-0.12em] top-[0.46em] h-[0.2em] -rotate-3 rounded-full bg-alarm" />
        </s>
        {' '}
      </>}
      {cutOut(word)}
    </span>
  )
}
