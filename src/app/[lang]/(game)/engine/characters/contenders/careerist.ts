import { INK, OUTLINE, WHITE, YELLOW, line, rectangle, shape } from '../../art.ts'
import { MOUTH, TEAR, eye, eyelid } from '../face.ts'
import { dressShoe, moved, outline } from '../parts.ts'
import type { IThrower } from './contender.ts'
import { briefcase, smallCard } from './things.ts'

const SKIN = '#f0b98f'
const SUIT = '#2f6a5c'
const SHOE = dressShoe('#5a3a28')
const LEFT_EYE = { x: -18, y: -5, radius: 14 }
const RIGHT_EYE = { x: 21, y: -5, radius: 14 }

const frowningLid = (x: number, slope: number) => shape(`M${x - 16},${-12 - slope} L${x + 16},${-12 + slope} L${x + 16},-28 H${x - 16}Z`, SKIN)
  + line(`M${x - 17},${-13 - slope} L${x + 17},${-13 + slope}`, INK, 7)
const grin = shape('M-26,16 Q4,22 34,6 Q34,34 6,37 Q-20,36 -26,16Z', WHITE, OUTLINE)

const openFace = [
  eye(LEFT_EYE, 6, { x: 4, y: 2 }),
  eye(RIGHT_EYE, 6, { x: 4, y: 2 }),
  frowningLid(-18, 6),
  frowningLid(21, -6),
  grin,
  line('M-23,25 Q8,30 33,18', INK, 3),
  rectangle(8, 21, 9, 8, YELLOW, outline(3)),
].join('')

const glint = (turn: number) => turn >= 0.25 ? '' : moved(`translate(12,25) scale(${Math.sin((turn + 0.04) / 0.25 * Math.PI) * 1.1})`,
  shape('M0,-11 L2.5,-2.5 L11,0 L2.5,2.5 L0,11 L-2.5,2.5 L-11,0 L-2.5,-2.5Z', '#fffbe0'))

/** Grins through the pain: a tooth is missing, the golden one is in its place. */
const grinning = (turn: number) => [
  line('M-33,-15 L-9,-6 L-32,3', INK, 6),
  eye(RIGHT_EYE, 5.5, { x: 3, y: 4 }),
  line('M34,-9 l-6,2 M34,0 l-6,-1', '#d64045', 2.5),
  shape('M4,-14 L38,-24 L38,-17 L5,-6Z', INK),
  grin,
  shape('M-13,20 L-4,20 L-4,28 L-12,27Z', MOUTH),
  line('M-23,25 Q8,30 33,18 M-13,20 L-11,34 M-3,20 V36 M20,14 L20,33', INK, 3),
  rectangle(8, 21, 9, 8, '#ffcf1a', outline(3)),
  glint(turn),
  shape(`M44,${2 + turn * 22} q-7,11 0,14 q7,-3 0,-14Z`, TEAR, outline(3)),
].join('')

const slickHair = shape('M-43,-10 Q-50,-56 6,-55 Q52,-52 43,-8 Q38,-30 20,-34 Q-10,-28 -30,-34 Q-40,-28 -43,-10Z', INK, OUTLINE)
  + line('M-26,-44 Q4,-52 30,-42 M-20,-38 Q4,-44 24,-38', '#6d6478', 3)

export const CAREERIST: IThrower = {
  skin: SKIN,
  sleeve: SUIT,
  legwear: { near: { color: SUIT, shoe: SHOE }, far: { color: '#234f45', shoe: SHOE }, width: 13 },
  scalp: `<ellipse rx="46" ry="43" fill="${SKIN}" ${OUTLINE}/>${moved('scale(1.09)', slickHair)}`,
  face: { frames: 1, seconds: 1, draw: () => openFace },
  blink: openFace + eyelid({ ...LEFT_EYE, y: 1 }, SKIN) + eyelid({ ...RIGHT_EYE, y: 1 }, SKIN),
  dyingFace: { frames: 12, seconds: 1.5, draw: grinning },
  torso: () => [
    shape('M-34,-98 Q0,-106 34,-98 L24,-62 L29,-32 Q0,-24 -29,-32 L-24,-62Z', SUIT, OUTLINE),
    shape('M-12,-100 L0,-60 L12,-100Z', WHITE, outline(3)),
    shape('M0,-94 L-6,-88 L-5,-64 L0,-56 L5,-64 L6,-88Z', INK, outline(3)),
    shape('M14,-80 l10,-6 l2,9Z', WHITE, outline(3)),
  ].join(''),
  keepsake: moved('translate(10,-52) rotate(-14) translate(0,-2)', briefcase()),
  armWidth: 14,
  holding: { hand: { x: -33, y: -26 }, side: 1, thing: () => moved('translate(0,24)', briefcase()), swing: 5.5 },
  toss: { height: -46, rise: 44, arc: -7 },
  held: { svg: smallCard(), x: 10, y: -9, angle: -14 },
  lean: { rest: 3, ahead: 4 },
}
