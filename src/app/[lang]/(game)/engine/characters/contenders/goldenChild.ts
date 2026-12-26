import { INK, OUTLINE, WHITE, circle, line, shape } from '../../art.ts'
import { TEAR, eye, eyelid } from '../face.ts'
import { moved, outline } from '../parts.ts'
import type { IThrower } from './contender.ts'
import { brokenTrophy, medal, trophy } from './things.ts'

const SKIN = '#ffd9bd'
const JACKET = '#2f5fa8'
const SLIPPER = shape('M-12,-4 Q4,-18 24,-8 Q32,2 28,9 H-13Z', '#ff9ec0', OUTLINE) + circle(16, -13, 7, WHITE, outline(4))
const LEFT_EYE = { x: -18, y: -6, radius: 14 }
const RIGHT_EYE = { x: 20, y: -8, radius: 15 }

const calmEyes = eye(LEFT_EYE, 7.5) + eye(RIGHT_EYE, 7.5)
const brows = line('M-34,-24 L-8,-24 M8,-32 Q22,-42 36,-30', INK, 6)
const smile = shape('M-20,20 Q6,24 30,8 Q30,34 6,36 Q-14,36 -20,20Z', WHITE, OUTLINE)

const wetEye = (x: number, tremble: number) => {
  const radius = 15
  return [
    circle(x, -6, radius, WHITE, outline(4)),
    circle(x + 1, -5, radius * 0.62, INK),
    circle(x - 3, -10, radius * 0.26, WHITE),
    circle(x + 5, -3, radius * 0.14, WHITE),
    shape(`M${x - 14},-1 Q${x - 7.5},${-4 + tremble * 0.6} ${x},-1 Q${x + 7.5},${2 - tremble * 0.6} ${x + 14},-1 A15,15 0 0 1 ${x - 14},-1Z`, TEAR),
    circle(x, -6, radius, 'none', outline(4)),
  ].join('')
}

/** Keeps the smile whatever happens, only the lip trembles. */
const brave = (turn: number) => {
  const tremble = Math.sin(turn * Math.PI * 8) * 1.1
  return [
    wetEye(-18, tremble),
    wetEye(20, tremble),
    line('M-35,-22 L-10,-31 M37,-22 L13,-31', INK, 6),
    shape(`M-20,20 Q6,24 30,8 Q31,${26 + tremble} 22,${33 + tremble} Q14,${31 - tremble} 7,${36 + tremble} Q-1,${33 - tremble} -8,${34 + tremble} Q-18,${31 - tremble} -20,20Z`, WHITE, OUTLINE),
    line('M-17,26 Q8,30 29,17', INK, 2.5),
    turn < 0.8 ? shape(`M33,${8 + turn * 32} q-7,11 0,14 q7,-3 0,-14Z`, TEAR, outline(3)) : '',
  ].join('')
}

const heart = (x: number, y: number) => shape(`M${x},${y + 5} l-5,-6 q0,-5 5,-2 q5,-3 5,2Z`, '#d64045')
const partedHair = shape('M-43,-12 Q-48,-54 -4,-54 Q50,-56 43,-12 Q36,-30 -14,-38 Q-30,-32 -43,-12Z', '#e0b040', OUTLINE)
  + line('M-14,-39 Q-8,-48 0,-52', WHITE, 3)

export const GOLDEN_CHILD: IThrower = {
  skin: SKIN,
  sleeve: JACKET,
  legwear: { near: { color: SKIN, shoe: SLIPPER }, far: { color: '#e8bd9e', shoe: SLIPPER }, width: 12 },
  scalp: `<ellipse rx="46" ry="43" fill="${SKIN}" ${OUTLINE}/>${moved('scale(1.09)', partedHair)}`,
  face: { frames: 1, seconds: 1, draw: () => calmEyes + eyelid({ ...LEFT_EYE, y: -9 }, SKIN) + brows + smile },
  blink: calmEyes + eyelid({ ...LEFT_EYE, y: -2 }, SKIN) + eyelid({ ...RIGHT_EYE, y: -4 }, SKIN) + brows + smile,
  dyingFace: { frames: 12, seconds: 1.8, draw: brave },
  torso: () => [
    shape('M-31,-52 H31 L35,-18 H4 L0,-30 L-4,-18 H-35Z', WHITE, OUTLINE),
    heart(-20, -32),
    heart(18, -34),
    heart(-6, -40),
    shape('M-32,-96 Q0,-106 32,-96 L35,-46 Q0,-38 -35,-46Z', JACKET, OUTLINE),
    shape('M-12,-99 L0,-66 L12,-99Z', WHITE, outline(3)),
    shape('M0,-92 L-6,-68 L0,-56 L6,-68Z', '#ffc857', outline(3)),
  ].join(''),
  keepsake: moved('translate(4,-58) rotate(14) translate(-2,-24)', brokenTrophy()),
  armWidth: 14,
  holding: { hand: { x: -60, y: -46 }, side: -1, thing: isDying => moved('translate(-2,-24)', isDying ? brokenTrophy() : trophy()) },
  toss: { height: -36, rise: 66, arc: 6 },
  held: { svg: moved('scale(.62)', medal()), x: 6, y: 14, angle: 0 },
  lean: { rest: 1, ahead: -4 },
}
