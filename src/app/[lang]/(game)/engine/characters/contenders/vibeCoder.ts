import { INK, OUTLINE, WHITE, circle, label, line, shape } from '../../art.ts'
import { MOUTH, TEAR } from '../face.ts'
import { keptLaptop, moved, outline } from '../parts.ts'
import type { IContender } from './contender.ts'
import { token } from './things.ts'

const SKIN = '#f1cfa6'
const STINK = '#7fae3a'
const SOCK = shape('M-11,-14 H8 Q10,-3 24,-2 Q30,3 26,9 H-12Z', '#f3eee2', OUTLINE) + line('M-10,-8 H8', INK, 3)
const SNEAKER = shape('M-12,-12 H4 Q10,-3 22,-2 Q29,0 28,7 H-13 Q-15,-3 -12,-12Z', '#58c9a3', OUTLINE) + shape('M-14,5 H28 V11 H-14Z', WHITE, outline(4))
const GREASY_HAIR = 'M-44,-4 L-50,-30 L-38,-34 L-44,-56 L-22,-48 L-12,-66 L2,-50 L22,-62 L24,-46 L46,-48 L40,-32 L50,-16 L42,-4 L32,-24 L22,-14 L12,-28 L0,-16 L-10,-28 L-22,-14 L-32,-26Z'

const stubble = line('M-26,24 v1 M-18,32 v1 M-6,38 v1 M8,38 v1 M20,33 v1 M29,24 v1', '#7a5a40', 4)

const loadingEye = (x: number, turn: number) => circle(x, -6, 16, WHITE, outline(4)) + moved(`translate(${x},-6) rotate(${turn * 360})`,
  `<circle r="8.3" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-dasharray="33.6 99"/>`)
const loading = (turn: number) => [
  line('M-32,13 Q-18,20 -6,13 M10,13 Q22,20 34,13', '#a07a9a', 5),
  loadingEye(-18, turn),
  loadingEye(21, turn),
  shape('M-9,24 Q3,19 15,24 Q14,34 3,34 Q-8,34 -9,24Z', MOUTH, OUTLINE),
  line('M13,31 v9', TEAR, 5),
].join('')

const errorEye = (x: number) => circle(x, -6, 16, WHITE, outline(4)) + line(`M${x - 6},-12 l12,12 m0,-12 l-12,12`, '#ff2f3d', 6)
const hung = (turn: number) => [
  errorEye(-18),
  errorEye(21),
  shape('M-14,21 Q4,15 23,22 Q23,35 4,35 Q-13,34 -14,21Z', MOUTH, OUTLINE),
  shape('M4,27 Q12,23 19,28 L20,40 Q12,48 5,40Z', '#ff8aa0', outline(3)),
  line(`M0,33 v${9 + Math.sin(turn * Math.PI * 2) * 3}`, TEAR, 5),
].join('')

const wisp = (x: number, y: number, bend: number, height: number) =>
  line(`M${x},${y} q${bend},${-height} 0,${-height * 2} q${-bend},${-height} 0,${-height * 2}`, STINK, 6)
export const stinkOverHead = (turn: number) => [-62, 0, 62]
  .map((x, i) => wisp(x, -226 - i % 2 * 8, 9 * Math.sin(turn * Math.PI * 2 + i), 9)).join('')
export const stinkOverAsh = (turn: number) => [[-66, -34], [-22, -104], [24, -112], [68, -34]]
  .map(([x, y], i) => wisp(x, y, 11 * Math.sin(turn * Math.PI * 2 + i), 11)).join('')

const stains = '<ellipse cx="-14" cy="-52" rx="9" ry="6" fill="#d9a441"/><ellipse cx="17" cy="-66" rx="6" ry="8" fill="#b9c46a"/>'
  + line('M-20,-40 l5,4 M22,-46 l-6,3', '#b9b2a4', 4)

export const VIBE_CODER: IContender = {
  skin: SKIN,
  sleeve: SKIN,
  legwear: { near: { color: '#6d6880', shoe: SOCK }, far: { color: '#565166', shoe: SNEAKER } },
  scalp: `<ellipse rx="46" ry="43" fill="${SKIN}" ${OUTLINE}/>${moved('scale(1.09)', shape(GREASY_HAIR, '#6b4a2f', OUTLINE))}${stubble}`,
  face: { frames: 8, seconds: 1.4, draw: loading },
  dyingFace: { frames: 6, seconds: 2.1, draw: hung },
  // Mirrored letters: the whole picture is mirrored back when he looks left.
  torso: direction => shape('M-33,-96 Q0,-104 33,-96 L38,-30 L20,-34 L2,-26 L-16,-34 L-38,-30Z', WHITE, OUTLINE) + stains
    + moved(`translate(1,-70) scale(${direction},1)`, label({ x: 0, y: 0, text: 'vibe', size: 15, anchor: 'middle', weight: 900 })),
  keepsake: keptLaptop() + moved('translate(-34,-52)', token(0)),
}
