import { INK, OUTLINE, WHITE, line, shape } from '../../art.ts'
import { MOUTH, TEAR, bandage, bruise, eye, eyelid } from '../face.ts'
import { dressShoe, moved, outline } from '../parts.ts'
import type { IThrower } from './contender.ts'
import { bill, phone } from './things.ts'

const SKIN = '#f0b98f'
const SUIT = '#7a8f5a'
const SHOE = moved('scale(1.15)', dressShoe('#8a4b22'))
const LEFT_EYE = { x: -19, y: -6, radius: 17 }
const RIGHT_EYE = { x: 21, y: -6, radius: 17 }
const FULL_TURN = Math.PI * 2

const sweat = shape('M44,-30 q-9,15 0,19 q9,-4 0,-19Z', TEAR, outline(3))
const openFace = [
  eye(LEFT_EYE, 10),
  eye(RIGHT_EYE, 10),
  line('M-38,-24 L-14,-33 M40,-24 L16,-33', INK, 5),
  shape('M-22,18 Q2,26 26,18 Q22,36 2,36 Q-18,36 -22,18Z', WHITE, OUTLINE),
  sweat,
].join('')

const bawling = (turn: number) => {
  const cry = Math.abs(Math.sin(turn * FULL_TURN))
  const open = cry * 5
  const wide = cry * 2
  return [
    line('M-33,-9 Q-18,6 -4,-9 M8,-9 Q22,6 36,-9', INK, 6),
    line('M-37,-21 L-12,-31 M40,-21 L15,-31', INK, 5),
    shape(`M-15,${18 - open * 0.3} Q3,${6 - open} 21,${17 - open * 0.3} Q${29 + wide},${37 + open * 0.6} 14,${38 + open * 0.5} Q2,${33 + open * 0.5} -10,${38 + open * 0.5} Q${-25 - wide},${37 + open * 0.6} -17,${17 - open * 0.3}Z`, MOUTH, OUTLINE),
    shape(`M-8,${35 + open * 0.4} Q2,22 12,${35 + open * 0.4} Q2,${31 + open * 0.4} -8,${35 + open * 0.4}Z`, '#ff8aa0'),
    shape(`M-7,${13 - open * 0.7} Q2,${9 - open * 0.8} 11,${13 - open * 0.7} L10,${18 - open * 0.7} H-6Z`, WHITE),
    sweat,
  ].join('')
}

const stream = (x: number, side: number, turn: number) => {
  const length = 30 + Math.sin(turn * FULL_TURN + x) * 3
  const radius = 7.5
  const end = x + side * 4
  return shape(`M${x - 3},0 C${x - 3},${length * 0.4} ${end - radius},${length * 0.55} ${end - radius},${length} A${radius},${radius} 0 0 0 ${end + radius},${length} C${end + radius},${length * 0.55} ${x + 3},${length * 0.4} ${x + 3},0Z`, TEAR, outline(3))
    + line(`M${end - 3},${length * 0.72} V${length + 1}`, '#d3f0ff', 3)
}
const splashes = (turn: number) => [0, 1, 2, 3].map(i => {
  const share = (turn + i / 4) % 1
  const x = 2 + (i % 2 ? 1 : -1) * (44 + share * 42)
  const y = -4 - Math.sin(share * 2.9) * 26 + share * 44
  return moved(`translate(${x},${y}) scale(${1.25 - share * 0.45})`, shape('M0,-12 Q9,2 7,6 Q0,14 -7,6 Q-9,2 0,-12Z', TEAR, outline(3)))
}).join('')

export const makeNephew = (currency: string): IThrower => ({
  skin: SKIN,
  sleeve: SUIT,
  legwear: { near: { color: SUIT, shoe: SHOE }, far: { color: '#5f7145', shoe: SHOE }, width: 20 },
  scalp: `<ellipse rx="46" ry="43" fill="${SKIN}" ${OUTLINE}/>`
    + moved('scale(1.09)', shape('M-43,-14 Q-48,-54 0,-54 Q48,-54 43,-14 Q24,-34 -4,-30 Q-26,-30 -43,-14Z', '#5b3420', OUTLINE)),
  face: { frames: 1, seconds: 1, draw: () => openFace },
  blink: openFace + eyelid({ ...LEFT_EYE, y: -2 }, SKIN) + eyelid({ ...RIGHT_EYE, y: -2 }, SKIN),
  dyingFace: { frames: 8, seconds: 0.67, draw: bawling },
  dyingTears: turn => bandage() + moved('translate(-3,-7) scale(.8)', bruise()) + stream(-27, -1, turn) + stream(31, 1, turn) + splashes(turn),
  torso: () => [
    shape('M-42,-92 Q0,-108 42,-92 L48,-24 Q0,-12 -48,-24Z', SUIT, OUTLINE),
    shape('M-13,-99 L0,-68 L13,-99Z', WHITE, outline(3)),
    shape('M-6,-90 H6 L11,-22 L0,-8 L-11,-22Z', '#d64045', outline(4)),
  ].join(''),
  keepsake: moved('translate(-24,-56) rotate(-14) translate(2,-6) rotate(-12)', phone()) + moved('translate(28,-56) rotate(-62)', bill(currency)),
  armWidth: 18,
  cuff: 15,
  holding: { hand: { x: -47, y: -126 }, side: -1, thing: () => moved('translate(2,-6) rotate(-12)', phone()), isOverHead: true },
  toss: { height: -54, rise: 42, arc: 7 },
  held: { svg: moved('scale(.62)', bill(currency)), x: 16, y: -10, angle: -18 },
  lean: { rest: -1, ahead: 4 },
})

