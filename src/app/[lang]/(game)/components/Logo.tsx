import { CutOutWord } from './CutOutWord'
import { Stamp } from './Stamp'

interface IProps { title: string }

export function Logo({ title }: IProps) {
  const [word, ...number] = title.split(' ')
  return (
    <h1 aria-label={title} className="w-fit">
      <CutOutWord word={word} width="min(46vw, 85vh, 640px)" />
      {' '}
      <Stamp className="mt-1 ml-auto text-5xl short:-mt-1 short:py-1 short:text-3xl">{number.join(' ')}</Stamp>
    </h1>
  )
}
