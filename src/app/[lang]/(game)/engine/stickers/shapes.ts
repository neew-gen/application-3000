const COLORS = {
  ink: '#221c26',
  white: '#fff',
  beige: '#e6dcc3',
  screen: '#b9e0c8',
  mouth: '#5c0d14',
  tongue: '#ff8aa0',
  brown: '#b9794a',
  dark: '#4a4553',
  yellow: '#ffd21f',
  red: '#e5303c',
  green: '#7cc47a',
  sky: '#9fd3ee',
  cardboard: '#d9a972',
  purple: '#9d86cf',
  grey: '#b9bfcc',
  orange: '#f59a3c',
  cream: '#fff0c2',
  skin: '#f0b98f',
}
export type TColor = keyof typeof COLORS

/** Drawn in a box of 100 by 100. No color: only the line. */
export interface IShape { tag: string, color?: TColor, lineColor: TColor, width: number, rotation?: string }

export const path = (commands: string, color?: TColor, width = 5): IShape => ({ tag: `path d="${commands}"`, color, lineColor: 'ink', width })
export const stroke = (commands: string, width = 4) => path(commands, undefined, width)

export const circle = ([x, y, radius]: [number, number, number], color?: TColor, width = 5): IShape =>
  ({ tag: `circle cx="${x}" cy="${y}" r="${radius}"`, color, lineColor: 'ink', width })
export const dot = (place: [number, number, number]) => circle(place, 'ink', 0)

export const ellipse = ([x, y, radiusX, radiusY]: [number, number, number, number], color: TColor, width = 5): IShape =>
  ({ tag: `ellipse cx="${x}" cy="${y}" rx="${radiusX}" ry="${radiusY}"`, color, lineColor: 'ink', width })

export const rotated = ([degrees, x, y]: [number, number, number], shapes: IShape[]): IShape[] =>
  shapes.map(shape => ({ ...shape, rotation: `rotate(${degrees} ${x} ${y})` }))
export const inRed = (shapes: IShape[]): IShape[] => shapes.map(shape => ({ ...shape, lineColor: 'red' }))

const PAPER_EDGE = 8

const draw = ({ tag, color, lineColor, width, rotation }: IShape) => {
  const transform = rotation ? ` transform="${rotation}"` : ''
  return `<${tag} fill="${color ? COLORS[color] : 'none'}" stroke="${COLORS[lineColor]}" stroke-width="${width}"${transform}/>`
}
const drawAround = (shapes: IShape[], color: TColor) =>
  shapes.map(shape => draw({ ...shape, color: shape.color && color, lineColor: color, width: shape.width + PAPER_EDGE })).join('')

export const STICKER_BOX = { x: -9, y: -9, width: 118, height: 120 }

/** The shapes cut out of white paper, with a shadow. A filter would do it too, but Safari draws filters blurred. */
export const stickerSvg = (shapes: IShape[]) => [
  '<g stroke-linecap="round" stroke-linejoin="round">',
  `<g opacity=".35" transform="translate(1.5 3)">${drawAround(shapes, 'ink')}</g>`,
  drawAround(shapes, 'white'),
  ...shapes.map(draw),
  '</g>',
].join('')
