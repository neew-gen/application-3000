import { INK, OUTLINE, WHITE, YELLOW, circle, label, line, rectangle, shape } from '../../art.ts'
import { moved, outline } from '../parts.ts'

const GREEN = '#2f7d43'
const RED = '#d64045'

const middleLabel = (y: number, text: string, size: number, fill: string) => label({ x: 0, y, text, size, fill, anchor: 'middle', weight: 900 })

export const bill = (currency: string) => [
  rectangle(-36, -20, 72, 40, '#5fbf6a', `rx="4" ${OUTLINE}`),
  rectangle(-28, -13, 56, 26, 'none', `rx="2" stroke="${GREEN}" stroke-width="2.5"`),
  circle(0, 0, 11, '#d8f2c9', `stroke="${GREEN}" stroke-width="2.5"`),
  middleLabel(6, currency, 16, GREEN),
].join('')

export const medal = () => [
  shape('M-16,-44 H-3 L6,-14 L-6,-10Z', RED, outline(4)),
  shape('M16,-44 H3 L-6,-14 L6,-10Z', '#e8686c', outline(4)),
  circle(0, 8, 23, YELLOW, OUTLINE),
  circle(0, 8, 15, '#ffe680', 'stroke="#d99a1f" stroke-width="3"'),
  middleLabel(16, '1', 22, '#a8650f'),
].join('')

const TOKEN_COLORS = ['#ff9f5a', '#f3eee2', '#58c9a3', '#ffd21f']
const TOKEN_SIGNS = [
  shape('M0,-9 Q1,-1 9,0 Q1,1 0,9 Q-1,1 -9,0 Q-1,-1 0,-9Z', WHITE, outline(2)),
  shape('M-5,-8 L7,1 L1,2 L-2,8Z', INK),
  shape('M-8,-6 H8 V4 H0 L-5,9 V4 H-8Z', WHITE, outline(2)),
  line('M-3,-6 L-8,0 L-3,6 M3,-6 L8,0 L3,6', INK, 3),
]
export const TOKEN_KINDS = TOKEN_COLORS.length
export const token = (kind: number) => circle(0, 0, 15, TOKEN_COLORS[kind], outline(4)) + TOKEN_SIGNS[kind]

export const cardWidth = (text: string) => Math.round(text.length * 11.5 + 46)
export const businessCard = (text: string) => {
  const width = cardWidth(text)
  return rectangle(-width / 2, -24, width, 48, '#fffaf0', `rx="3" ${OUTLINE}`)
    + rectangle(7 - width / 2, -17, 8, 34, '#d9a93a')
    + moved('translate(8,0)', middleLabel(7, text, 19, INK))
}
export const smallCard = () => rectangle(-13, -9, 28, 18, '#fffaf0', `rx="2" ${outline(4)}`) + rectangle(-9, -5, 4, 10, '#d9a93a')

export const phone = () => rectangle(-9, -26, 18, 46, '#2a2f45', `rx="5" ${outline(4)}`)

export const briefcase = () => [
  line('M-9,-19 V-27 H9 V-19', INK, 6),
  rectangle(-31, -19, 62, 40, '#8a4b22', `rx="5" ${OUTLINE}`),
  line('M-31,-2 H31', INK, 3),
  rectangle(-6, -7, 12, 11, YELLOW, outline(3)),
].join('')

const LEFT_HANDLE = 'M-17,-20 Q-34,-18 -30,-4 Q-27,4 -13,3'
const RIGHT_HANDLE = 'M17,-20 Q34,-18 30,-4 Q27,4 13,3'
const FOOT = 'M-5,11 H5 V20 H13 V28 H-13 V20 H-5Z'

export const trophy = () => [
  line(`${LEFT_HANDLE} ${RIGHT_HANDLE}`, INK, 10),
  line(`${LEFT_HANDLE} ${RIGHT_HANDLE}`, YELLOW, 4),
  shape('M-19,-27 H19 Q19,8 0,11 Q-19,8 -19,-27Z', YELLOW, OUTLINE),
  line('M-9,-18 V-6', '#fff6c4', 4),
  shape(FOOT, '#d99a1f', outline(4)),
].join('')

/** Its colours are a little different from the whole one: these stay when the owner turns grey. */
export const brokenTrophy = () => [
  line(LEFT_HANDLE, INK, 10),
  line(LEFT_HANDLE, '#ffcf1a', 4),
  line('M17,-20 L25,-20 M13,3 L20,2', INK, 9),
  line('M17,-20 L24,-20 M13,3 L19,2', '#ffcf1a', 4),
  shape('M-19,-27 L-4,-27 L0,-19 L6,-27 H19 Q19,8 0,11 Q-19,8 -19,-27Z', '#ffcf1a', OUTLINE),
  line('M0,-19 L-5,-11 L4,-4 L-2,4', INK, 3.5),
  line('M-11,-17 V-7', '#fffbe0', 4),
  shape(FOOT, '#d99a1e', outline(4)),
].join('')
