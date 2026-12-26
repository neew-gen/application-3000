import { circle, dot, path, stroke, type IShape, type TColor } from './shapes.ts'

type TPoint = [number, number]

/** The faces are the same as those of the applicants: eyes of different size, a mouth with the tongue out. */
export const eyes = ([x, y]: TPoint, size = 1): IShape[] => [
  circle([x - 9 * size, y, 8 * size], 'white', 3.5),
  circle([x + 9 * size, y - 2 * size, 6 * size], 'white', 3.5),
  dot([x - 12 * size, y + 2 * size, 2.8 * size]),
  dot([x + 11 * size, y - 4 * size, 2.4 * size]),
]

export const mouth = ([x, y]: TPoint, size = 1): IShape[] => {
  const [half, depth] = [12 * size, 17 * size]
  const lips = `M${x - half} ${y}q${half} ${-5 * size} ${25 * size} 0q0 ${depth} ${-13 * size} ${depth}q${-half} 0 ${-half} ${-depth}z`
  const tongue = `M${x - 2 * size} ${y + 10 * size}h${8 * size}v${half}q${-4 * size} ${5 * size} ${-8 * size} 0z`
  return [path(lips, 'mouth', 3.5), path(tongue, 'tongue', 3)]
}

export const crossedEye = ([x, y]: TPoint) => stroke(`M${x - 4} ${y - 4}l8 8m0 -8l-8 8`, 3.5)

export const envelope = ([x, y, width, height]: [number, number, number, number], color: TColor = 'white'): IShape[] => [
  path(`M${x} ${y + 2}l${width} -3 2 ${height} ${-width} 2z`, color, 4.5),
  stroke(`M${x} ${y + 3}l${width * 0.52} ${height * 0.52} ${width * 0.5} ${-height * 0.6}`, 3.5),
]

export const monitor = (face: IShape[], color: TColor = 'beige'): IShape[] => [
  path('M12 12l74-4 5 58-77 5z', color),
  path('M20 19l60-3 3 42-62 4z', 'screen', 4),
  ...face,
  path('M38 71l26-1 5 13-37 1z', color, 4.5),
  stroke('M24 88l55-2', 6),
]

export const SUITCASE: IShape[] = [
  stroke('M35 34c-2-20 28-22 29-2', 6),
  path('M10 35l78-4 4 48-80 6z', 'brown'),
  stroke('M27 34l2 49M73 32l3 47'),
]
