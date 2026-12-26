import { INK, OUTLINE, WHITE, bubbleWidth, circle, label, line, rectangle, shape, type TDirection } from '../art.ts'
import type { TGameTexts } from '@/i18n/ru'
import type { ITexture } from '../textures.ts'
import { ARM_FRAMES, REFUSING_BONE, bendLimb, refusingArm } from './motion.ts'
import { bentLimb, dressShoe, hand, legsTextures, moved, outline } from './parts.ts'

export const HR_FIGURE_SCALE = 0.66
export const CUP_FRAMES = 8

const SUIT = '#4a5578'
const HEADSET = '#2a2f45'
const RED = '#d64045'
const COFFEE = '#7a4a24'
const SKIN_BY_REDNESS = ['#f3c19c', '#f3a688', '#f28a72', '#f0664f', '#ee3b2f']
const DIRECTIONS = [1, -1] as const
const SHOE = dressShoe('#3a3340')
export const LEGWEAR = { near: { color: '#343a55', shoe: SHOE }, far: { color: '#272c42', shoe: SHOE } }

const HR_FACES = ['calm', 'blink', 'twitch'] as const
export type THrFace = typeof HR_FACES[number]

const PUPILS = [7.5, 7, 6, 5, 4]
const EYES = [14, 14, 14.5, 14.5, 14.5]
const BROWS = [
  '',
  line('M-34,-29 Q-20,-34 -8,-29 M12,-29 Q24,-34 38,-29', INK, 5),
  line('M-36,-31 L-8,-24 M40,-31 L12,-24', INK, 6),
  line('M-33,-26 L-5,-15 M37,-26 L9,-15', INK, 7),
  line('M-33,-27 L-5,-16 M37,-27 L9,-16', INK, 7),
]
const SMILES = [[1, 1], [1.03, 1], [1.08, 1.05], [1.13, 1.1], [1.13, 1.1]]

/** The same smile at every stage: it only gets wider, and the teeth clench. */
const smile = (redness: number) => {
  const [width, height] = SMILES[redness]
  const teeth = redness < 2 ? '' : line('M-15,15 L-13,31 M0,16 V33 M15,15 L14,31', INK, 2.5)
  return moved(`translate(1,20) scale(${width},${height}) translate(-1,-20)`,
    shape('M-28,10 Q0,18 30,10 Q28,34 1,34 Q-26,34 -28,10Z', WHITE, OUTLINE) + line('M-26,21 Q0,28 28,21', INK, 3) + teeth)
}

interface IHrHead { redness: number, face: THrFace }

const hrEye = (x: number, { redness, face }: IHrHead) => {
  const radius = EYES[redness]
  const skin = SKIN_BY_REDNESS[redness]
  const side = Math.sign(x)
  const edge = x + side * (radius - 2)
  return [
    circle(x, -8, radius, WHITE, outline(4)),
    redness < 3 ? '' : line(`M${edge},-13 l${-side * 7},3 M${edge},-3 l${-side * 7},-2`, RED, 2.5),
    circle(x + 2, -6, PUPILS[redness], INK),
    circle(x, -9, 2, WHITE),
    face === 'blink' ? shape(`M${x - 14},2 A14,14 0 0 1 ${x + 14},2Z`, skin, OUTLINE) : '',
    face === 'twitch' && x > 0
      ? shape(`M${x - radius},-8 A${radius},${radius} 0 0 1 ${x + radius},-8 V-5 H${x - radius}Z`, skin, outline(4))
      : '',
  ].join('')
}

const head = (options: IHrHead) => moved('translate(0,-146) scale(1.2)', [
  `<ellipse rx="46" ry="43" fill="${SKIN_BY_REDNESS[options.redness]}" ${OUTLINE}/>`,
  shape('M-46,-8 Q-52,-56 6,-54 Q52,-52 46,-8 Q36,-34 -10,-32 Q-34,-30 -46,-8Z', '#5c2f1c', OUTLINE),
  line('M-47,-6 C-54,-72 54,-72 47,-6', INK, 7),
  rectangle(-56, -16, 14, 28, HEADSET, `rx="6" ${OUTLINE}`),
  rectangle(42, -16, 14, 28, HEADSET, `rx="6" ${OUTLINE}`),
  hrEye(-18, options),
  hrEye(20, options),
  BROWS[options.redness],
  smile(options.redness),
].join(''))

/** The whole picture is mirrored when the HR looks left, so the letters are mirrored in advance. */
const torso = (direction: TDirection) => [
  shape('M-32,-96 Q0,-106 32,-96 L36,-34 Q0,-22 -36,-34Z', SUIT, OUTLINE),
  shape('M-11,-99 L0,-74 L11,-99Z', WHITE, outline(3)),
  line('M-14,-94 L4,-58 L16,-94', RED, 5),
  rectangle(-10, -60, 30, 22, WHITE, `rx="3" ${outline(3)}`),
  moved(`translate(5,-44) scale(${direction},1)`, label({ x: 0, y: 0, text: 'HR', size: 13, anchor: 'middle', weight: 900 })),
].join('')

const steamOverCup = (turn: number) => [-9, 9]
  .map((x, i) => `M${x},-50 q${6 * Math.sin(turn * Math.PI * 2 + i)},-9 0,-18`)
  .map(path => line(path, WHITE, 5)).join('')

const splashes = (redness: number, turn: number) => {
  const isFurious = redness === 4
  return Array.from({ length: isFurious ? 5 : 3 }, (_, i) => {
    const share = (turn + i / 5) % 1
    const x = (i - (isFurious ? 3 : 1.6)) * (isFurious ? 20 : 16) * share * 1.6
    const y = -44 - Math.sin(share * 2.6) * (isFurious ? 46 : 26) + share * 18
    return moved(`translate(${x},${y}) scale(${1.25 - share * 0.4})`, shape('M0,-7 Q6,1 0,5 Q-6,1 0,-7Z', COFFEE, outline(3)))
  }).join('')
}

const CUP_SQUEEZE = [0, 0, 3, 7, 11]
const cupLid = shape('M-19,-42 H19 L25,-28 H-25Z', '#3a3340', OUTLINE)
const overCup = (redness: number, turn: number) => {
  if (redness < 3) return cupLid
  if (redness === 3) return splashes(redness, turn) + moved('rotate(-7)', cupLid)
  return `<ellipse cy="-30" rx="21" ry="6" fill="${COFFEE}" ${outline(4)}/>${splashes(redness, turn)}`
}
const cup = (redness: number, turn: number) => {
  const side = 20 - CUP_SQUEEZE[redness] * 1.6
  return [
    redness < 3 ? steamOverCup(turn) : '',
    shape(`M-22,-30 H22 Q${side},2 16,34 H-16 Q${-side},2 -22,-30Z`, WHITE, OUTLINE),
    shape(`M-20,-10 H20 Q${side - 1},4 17,16 H-17 Q${1 - side},4 -20,-10Z`, '#b9824f', OUTLINE),
    overCup(redness, turn),
  ].join('')
}

const CUP_SHOULDER = { x: -22, y: -78 }
const armWithCup = (redness: number, frame: number) => {
  const limb = bendLimb({ from: CUP_SHOULDER, to: { x: -60, y: -50 }, bone: REFUSING_BONE, side: -1 })
  const { x, y } = limb.end
  return [
    bentLimb({ from: CUP_SHOULDER, ...limb, color: SUIT, width: 14 }),
    moved(`translate(${x - 3},${y - 8})`, cup(redness, frame / CUP_FRAMES)),
    moved(`translate(${x},${y})`, hand(SKIN_BY_REDNESS[redness])),
  ].join('')
}

const refusedResume = (stamp: string) => moved('scale(.72)', [
  shape('M-32,-42 H18 L32,-28 V42 H-32Z', WHITE, OUTLINE),
  shape('M18,-42 V-28 H32Z', '#cfd3dc', outline(4)),
  rectangle(-22, -31, 24, 26, '#9fc0dc', outline(3)),
  circle(-10, -21, 6, '#f0b98f'),
  shape('M-20,-6 Q-10,-18 0,-6Z', '#39445c'),
  line('M9,-18 H22 M9,-9 H22 M-20,24 H20 M-20,33 H8', '#a9a5ae', 4),
  moved('rotate(-14)', rectangle(-45, -4, 90, 27, WHITE, `rx="4" stroke="${RED}" stroke-width="5"`)
    + label({ x: 0, y: 16, text: stamp, size: 20, fill: RED, anchor: 'middle', weight: 900 })),
].join(''))

/** As wide as a phrase in a bubble: the look changes, not how easy it is to be hit. */
const stampedPhrase = (text: string) => {
  const width = bubbleWidth(text)
  const right = width / 2
  return [
    shape(`M${-right},-27 H${right - 14} L${right},-13 V27 H${-right}Z`, WHITE, OUTLINE),
    shape(`M${right - 14},-27 V-13 H${right}Z`, '#cfd3dc', outline(4)),
    moved('rotate(-2)', rectangle(8 - right, -17, width - 24, 34, 'none', `rx="4" stroke="${RED}" stroke-width="4"`)
      + label({ x: -4, y: 7, text: text.toUpperCase(), size: 17, fill: RED, anchor: 'middle', weight: 900 })),
  ].join('')
}

export const hrHeadKey = (redness: number, face: THrFace) => `hr-head:${redness}:${face}`
export const hrTorsoKey = (direction: number) => `hr-torso:${direction}`
export const hrArmKey = (frame: number) => `hr-arm:${frame}`
export const hrCupKey = (redness: number, frame: number) => `hr-cup:${redness}:${frame}`
export const hrHandKey = (redness: number) => `hr-hand:${redness}`
export const refusalKey = (text: string) => `refusal:${text}`

const cupBox = (redness: number) => redness < 3
  ? { x: -92, y: -134, width: 84, height: 122 }
  : { x: -168, y: -164, width: 176, height: 152 }

const HEAD_BOX = { x: -74, y: -226, width: 148, height: 140 }
const HAND_BOX = { x: -14, y: -14, width: 28, height: 28 }
const TORSO_BOX = { x: -42, y: -108, width: 84, height: 86 }

const stageTextures = (_: string, redness: number) => [
  ...HR_FACES.map(face => ({ key: hrHeadKey(redness, face), svg: head({ redness, face }), box: HEAD_BOX })),
  ...Array.from({ length: CUP_FRAMES }, (_, frame) => ({
    key: hrCupKey(redness, frame),
    svg: armWithCup(redness, frame),
    box: cupBox(redness),
  })),
  { key: hrHandKey(redness), svg: hand(SKIN_BY_REDNESS[redness]), box: HAND_BOX },
]

export const hrTextures = ({ stamp, refusals }: TGameTexts): ITexture[] => [
  ...[
    ...legsTextures('hr', LEGWEAR),
    ...SKIN_BY_REDNESS.flatMap(stageTextures),
    ...DIRECTIONS.map(direction => ({ key: hrTorsoKey(direction), svg: torso(direction), box: TORSO_BOX })),
    ...Array.from({ length: ARM_FRAMES }, (_, frame) => ({
      key: hrArmKey(frame),
      svg: bentLimb({ ...refusingArm(frame / (ARM_FRAMES - 1)), color: SUIT, width: 14 }),
      box: { x: 4, y: -140, width: 96, height: 120 },
    })),
    { key: 'hr-refusal', svg: refusedResume(stamp), box: { x: -40, y: -36, width: 80, height: 72 } },
  ].map(texture => ({ ...texture, scale: HR_FIGURE_SCALE })),
  ...refusals.map(text => ({
    key: refusalKey(text),
    svg: stampedPhrase(text),
    box: { x: -bubbleWidth(text) / 2 - 6, y: -32, width: bubbleWidth(text) + 12, height: 64 },
    scale: 1,
  })),
]
