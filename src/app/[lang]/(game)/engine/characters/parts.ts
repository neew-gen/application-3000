import { INK, OUTLINE, WHITE, YELLOW, circle, line, rectangle, shape } from '../art.ts'
import type { IPoint } from '../geometry.ts'
import type { ITexture } from '../textures.ts'
import { ARM_BONE, RUN_FRAMES, STANDING_HEIGHT, bendLimb, footAt, runningHeight, strikingArm, type IFoot } from './motion.ts'

export const FIGURE_SCALE = 0.62

export const outline = (width: number) => OUTLINE.replace('"5"', `"${width}"`)
export const moved = (transform: string, svg: string) => `<g transform="${transform}">${svg}</g>`

const point = ({ x, y }: IPoint) => `${x.toFixed(1)},${y.toFixed(1)}`
const polygon = (points: IPoint[]) => `M${points.map(point).join(' L')}Z`

interface IBentLimb { from: IPoint, joint: IPoint, end: IPoint, color: string, width: number }
export const bentLimb = ({ from, joint, end, color, width }: IBentLimb) => {
  const path = `M${point(from)} L${point(joint)} L${point(end)}`
  return line(path, INK, width + 8) + line(path, color, width)
}

const LEG_BONE = 25
const HIP_HEIGHT = -44
const ANKLE = 13

interface ILegLook { color: string, shoe: string }
export interface ILegwear { near: ILegLook, far: ILegLook, width?: number }

const sneaker = (color: string) => shape('M-12,-12 H4 Q10,-3 22,-2 Q29,0 28,7 H-13 Q-15,-3 -12,-12Z', color, OUTLINE)
  + shape('M-14,5 H28 V11 H-14Z', WHITE, outline(4))
export const JEANS: ILegwear = { near: { color: '#43506b', shoe: sneaker('#d64045') }, far: { color: '#2c3548', shoe: sneaker('#b9323a') } }

export const dressShoe = (color: string) => shape('M-12,-12 H4 Q12,-5 27,-1 Q32,3 30,9 H-13 Q-15,-3 -12,-12Z', color, OUTLINE)
  + line('M-12,9 H29', INK, 5)

interface ILegPlace { hipX: number, foot: IFoot }
interface ILeg extends ILegPlace { height: number, look: ILegLook, width?: number }
const leg = ({ hipX, height, foot, look, width = 15 }: ILeg) => {
  const angle = foot.angle * Math.PI / 180
  const ankle = { x: foot.x + ANKLE * Math.sin(angle), y: foot.y - ANKLE * Math.cos(angle) }
  const from = { x: hipX, y: height + HIP_HEIGHT }
  const { joint, end } = bendLimb({ from, to: ankle, bone: LEG_BONE, side: -1 })
  return moved(`translate(${end.x},${end.y + 2}) rotate(${foot.angle})`, look.shoe)
    + bentLimb({ from, joint, end, color: look.color, width })
}

const pairOfLegs = ({ near, far, width }: ILegwear, height: number, places: { near: ILegPlace, far: ILegPlace }) =>
  leg({ ...places.far, height, look: far, width }) + leg({ ...places.near, height, look: near, width })

const runningLegs = (legwear: ILegwear, frame: number) => {
  const step = frame / RUN_FRAMES
  return pairOfLegs(legwear, runningHeight(step * Math.PI * 2), {
    far: { hipX: 12, foot: footAt(step + 0.5) },
    near: { hipX: -4, foot: footAt(step) },
  })
}

export const standingLegs = (legwear = JEANS) => pairOfLegs(legwear, STANDING_HEIGHT, {
  far: { hipX: 13, foot: { x: 15, y: 0, angle: 0 } },
  near: { hipX: -15, foot: { x: -21, y: 0, angle: 0 } },
})

const jumpingLegs = (legwear: ILegwear) => pairOfLegs(legwear, STANDING_HEIGHT, {
  far: { hipX: 12, foot: { x: 30, y: -24, angle: -12 } },
  near: { hipX: -4, foot: { x: -32, y: -16, angle: 46 } },
})

const LEGS_BOX = { x: -66, y: -82, width: 132, height: 98 }

export const armBehind = (lift: number, color: string) => bentLimb({ ...strikingArm(lift), color, width: 14 })
export const hand = (skin: string) => circle(0, 0, 10, skin, OUTLINE)

const HOLDING_SHOULDER = { x: -18, y: -76 }
export const holdingArm = (color: string) => {
  const limb = bendLimb({ from: HOLDING_SHOULDER, to: { x: 54, y: -42 }, bone: ARM_BONE, side: 1 })
  return bentLimb({ from: HOLDING_SHOULDER, ...limb, color, width: 14 })
}

export const LAPTOP_X = 76
const LAPTOP_DEPTH = { x: 11, y: -9 }
const HINGE = { x: 34, y: 0 }

/** Turned to its owner a little: the base and the lid have the same depth, otherwise it looks crooked. */
export const laptop = (skin: string, isFlashing = false) => {
  const lidAngle = (isFlashing ? 25 : 20) * Math.PI / 180
  const onLid = (depth: number, height: number) => ({
    x: HINGE.x + LAPTOP_DEPTH.x * depth + 60 * Math.sin(lidAngle) * height,
    y: HINGE.y + LAPTOP_DEPTH.y * depth - 60 * Math.cos(lidAngle) * height,
  })
  const keyboard = [{ x: -34, y: 0 }, HINGE, onLid(1, 0), { x: -34 + LAPTOP_DEPTH.x, y: LAPTOP_DEPTH.y }]
  const screen = [onLid(0.24, 0.1), onLid(0.8, 0.1), onLid(0.8, 0.92), onLid(0.24, 0.92)]
  return [
    shape(polygon(keyboard), '#d5dae3', OUTLINE),
    line('M-20,-4.5 H30', '#6b7386', 3.5),
    shape('M-34,0 H34 V7 Q34,9 31,9 H-31 Q-34,9 -34,7Z', '#9aa3b5', OUTLINE),
    shape(polygon([HINGE, onLid(1, 0), onLid(1, 1), onLid(0, 1)]), '#9aa3b5', OUTLINE),
    shape(polygon(screen), isFlashing ? YELLOW : '#bff0ff'),
    moved('translate(-22,10)', hand(skin)),
  ].join('')
}

const ASH = '#aaa6b0'
export const ashCrumb = (x: number, y: number, radius: number) => circle(x, y, radius, ASH, outline(3))

const SPECKS = [[-30, -20], [-12, -36], [-52, -9], [-8, -12], [4, -26], [-34, -7], [32, -14], [50, -8]]
const heap = () => [
  shape('M-88,0 Q-66,-8 -50,-22 L-40,-26 Q-26,-46 -12,-54 L-2,-60 L10,-54 Q28,-42 40,-26 L52,-20 Q68,-8 88,0Z', ASH, OUTLINE),
  shape('M12,-50 Q28,-38 38,-24 L51,-17 Q64,-7 78,-3 H18 Q30,-14 20,-26 Q22,-38 12,-50Z', '#8a8592'),
  ...SPECKS.map(([x, y], i) => circle(x, y, 2.2 + i % 3 * 0.7, i % 2 ? '#77727f' : '#d6d3da')),
  ashCrumb(-98, -4, 5),
  ashCrumb(101, -3, 4),
].join('')

export const keptLaptop = () => moved('translate(16,-46) rotate(16)', rectangle(-32, -40, 64, 46, '#9aa3b5', `rx="5" ${OUTLINE}`)
  + rectangle(-24, -32, 48, 32, '#d8f1ff', `rx="2" ${outline(3)}`))

const puff = () => {
  const clouds = [[-11, 3, 10], [2, -5, 13], [14, 4, 9]]
  return clouds.map(([x, y, radius]) => circle(x, y, radius + 4, INK)).join('') + clouds.map(([x, y, radius]) => circle(x, y, radius, WHITE)).join('')
}

const FIRST_CRACK = 'M-34,-196 L-18,-172 L-30,-150 L-10,-128'
const MORE_CRACKS = ' M40,-186 L26,-160 L42,-140 M4,-84 L-8,-62 L8,-44'
const CRACKS_BOX = { x: -50, y: -210, width: 110, height: 180 }

const MOUTH = '#5c0d14'
/** Tears, a gold tooth, a broken cup, crosses in the eyes, the stink. */
const NEVER_GREY = new Set(['#58b4e8', '#d3f0ff', '#ffcf1a', '#fffbe0', '#d99a1e', '#ff2f3d', '#7fae3a'])
const greyOf = (color: string) => {
  if (NEVER_GREY.has(color)) return color
  if (color === MOUTH) return '#6d6972'
  const full = color.length === 4 ? color.slice(1).replace(/./g, '$&$&') : color.slice(1)
  const [red, green, blue] = [0, 2, 4].map(start => parseInt(full.slice(start, start + 2), 16))
  const lightest = Math.min(red, green, blue) > 235 ? 255 : 214
  const lightness = Math.min(lightest, Math.round((red * 0.213 + green * 0.715 + blue * 0.072) * 1.12))
  return `#${lightness.toString(16).padStart(2, '0').repeat(3)}`
}
/** Not a filter: Safari does not draw filters inside pictures. */
export const inGrey = (svg: string) => svg.replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, greyOf)

export const legsKey = (owner: string, pose: number | 'stand' | 'jump') => `legs:${owner}:${pose}`

export const legsTextures = (owner: string, legwear: ILegwear) => [
  ...Array.from({ length: RUN_FRAMES }, (_, frame) => ({ key: legsKey(owner, frame), svg: runningLegs(legwear, frame) })),
  { key: legsKey(owner, 'stand'), svg: standingLegs(legwear) },
  { key: legsKey(owner, 'jump'), svg: jumpingLegs(legwear) },
].map(texture => ({ ...texture, box: LEGS_BOX }))

/** Parts that are the same for everybody. */
export const commonTextures = (): ITexture[] => [
  ...legsTextures('crowd', JEANS),
  { key: 'cracks:1', svg: line(FIRST_CRACK, INK, 4), box: CRACKS_BOX },
  { key: 'cracks:2', svg: line(FIRST_CRACK + MORE_CRACKS, INK, 4), box: CRACKS_BOX },
  { key: 'ash', svg: heap(), box: { x: -108, y: -66, width: 218, height: 72 } },
  { key: 'ash:laptop', svg: keptLaptop(), box: { x: -36, y: -96, width: 110, height: 96 } },
  { key: 'puff', svg: puff(), box: { x: -28, y: -24, width: 58, height: 44 } },
].map(texture => ({ ...texture, scale: FIGURE_SCALE }))
