import { INK, OUTLINE, WHITE, circle, line, rectangle, shape } from '../art.ts'
import type { IPoint } from '../geometry.ts'
import { moved, outline } from './parts.ts'

export const MOUTH = '#5c0d14'
export const TEAR = '#58b4e8'

export interface IEye extends IPoint { radius: number }

const RIGHT_DOWN: IPoint = { x: 2, y: 2 }
export const eye = ({ x, y, radius }: IEye, pupil: number, look = RIGHT_DOWN) => [
  circle(x, y, radius, WHITE, outline(4)),
  circle(x + look.x, y + look.y, pupil, INK),
  circle(x + look.x - pupil * 0.3, y + look.y - pupil * 0.4, pupil * 0.32, WHITE),
].join('')

export const eyelid = ({ x, y, radius }: IEye, skin: string) =>
  shape(`M${x - radius},${y} A${radius},${radius} 0 0 1 ${x + radius},${y}Z`, skin, outline(4))

export const bruise = () => '<ellipse cx="-20" cy="10" rx="17" ry="9" fill="#6b3f86" opacity=".55"/><ellipse cx="-20" cy="11" rx="10" ry="5" fill="#3f2458" opacity=".45"/>'
export const plaster = () => moved('translate(27,-25) rotate(24)', rectangle(-15, -6, 30, 12, '#f7d9a8', `rx="5" ${outline(3)}`)
  + rectangle(-5, -5, 10, 10, '#e8b978'))

const BANDAGE = '#fbf8f0'
export const bandageInHood = () => [
  shape('M-37,-27 Q-6,-46 28,-36 L40,-18 Q2,-34 -41,-12Z', BANDAGE, OUTLINE),
  shape('M-34,-30 L-20,-39 L42,-12 L41,0Z', BANDAGE, OUTLINE),
  line('M-27,-31 L41,-6', '#c9c4cf', 3),
].join('')
export const bandage = () => [
  shape('M-49,-18 Q0,-42 49,-24 L46,-42 Q0,-60 -45,-36Z', BANDAGE, OUTLINE),
  line('M-47,-27 Q0,-51 47,-33', '#c9c4cf', 3),
  shape('M-40,-44 L-22,-53 L50,-14 L48,2Z', BANDAGE, OUTLINE),
  line('M-31,-48 L48,-6', '#c9c4cf', 3),
].join('')
