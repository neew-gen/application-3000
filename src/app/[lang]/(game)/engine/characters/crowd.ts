import { INK, OUTLINE, WHITE, circle, line, shape } from '../art.ts'
import type { ITexture } from '../textures.ts'
import { burntTextures } from './burnout.ts'
import { MOUTH, TEAR, bandageInHood, bruise, eye, eyelid, plaster } from './face.ts'
import { ARM_FRAMES, STANDING_HEIGHT } from './motion.ts'
import { FIGURE_SCALE, LAPTOP_X, armBehind, hand, holdingArm, inGrey, laptop, moved, outline, standingLegs } from './parts.ts'

interface ILook { skin: string, hair: string, hoodie: string }
const CROWD_LOOKS: ILook[] = [
  { skin: '#f0b98f', hair: '#5b3420', hoodie: '#7a8f5a' },
  { skin: '#8f5a3a', hair: '#221c26', hoodie: '#b0683c' },
  { skin: '#f5cba6', hair: '#8c3a20', hoodie: '#8a6aa8' },
  { skin: '#c98a5a', hair: '#221c26', hoodie: '#4a8a90' },
  { skin: '#ffd0ac', hair: '#c9502a', hoodie: '#8a8f9c' },
  { skin: '#e3a878', hair: '#3a3340', hoodie: '#a85a6a' },
]
const LOOKS: Record<string, ILook> = Object.fromEntries([
  ...CROWD_LOOKS.entries(),
  ['you', { skin: '#f0b98f', hair: '#5b3420', hoodie: '#ffd21f' }],
])
const ANGRY_SKIN = '#f0664f'

export const lookOf = (id: string) => id === 'you' ? id : String(Number(id) % CROWD_LOOKS.length)

const eyeBags = () => [-18, 22].map(x => line(`M${x - 12},12 Q${x},20 ${x + 12},12`, '#8d6aa8', 6)).join('')

const sleepyEyes = (skin: string, isBlinking: boolean) => [
  eyeBags(),
  eye({ x: -18, y: -2, radius: 14 }, 6, { x: 6, y: 6 }),
  eye({ x: 22, y: -2, radius: 14 }, 6, { x: 6, y: 6 }),
  eyelid({ x: -18, y: isBlinking ? 6 : 1, radius: 14 }, skin),
  eyelid({ x: 22, y: isBlinking ? 6 : -1, radius: 14 }, skin),
].join('')

const quietMouth = () => line('M-10,29 Q2,25 16,30', INK, 5)
const talkingMouth = () => `<ellipse cx="3" cy="28" rx="12" ry="10" fill="${MOUTH}" ${outline(4)}/>`

const furiousFace = () => [
  eyeBags(),
  eye({ x: -18, y: -4, radius: 17 }, 4),
  eye({ x: 22, y: -4, radius: 17 }, 4),
  line('M-32,-8 l8,3 M-31,2 l7,-2 M36,-8 l-8,3 M35,2 l-7,-2', '#d64045', 2.5),
  shape('M-38,-30 L-1,-16 L-1,-4 L-38,-17Z M42,-30 L5,-16 L5,-4 L42,-17Z', INK),
  shape('M-14,16 Q3,10 20,16 L29,41 Q3,48 -23,41Z', MOUTH, OUTLINE),
  shape('M-12,18 Q3,13 18,18 L20,24 Q3,20 -14,24Z M-19,38 Q3,43 25,38 L23,32 Q3,37 -17,32Z', WHITE),
].join('')

const dyingEye = (x: number, side: number) => [
  circle(x, -4, 14, WHITE, outline(4)),
  circle(x + 1, 3, 6, INK),
  circle(x - 1, 1, 2, WHITE),
  line(`M${x - side * 13},-27 L${x + side * 13},-19`, INK, 5),
].join('')
const dyingFace = () => [
  dyingEye(-18, -1),
  dyingEye(21, 1),
  line('M-14,31 Q2,15 20,31', INK, 6),
  shape('M33,8 q-8,14 0,18 q8,-4 0,-18Z', TEAR, outline(3)),
].join('')

const WOUNDS = [() => '', () => bruise() + plaster(), () => bruise() + bandageInHood()]

const FACES = ['calm', 'blink', 'talk', 'furious'] as const
export type TFace = typeof FACES[number]
interface IHead { look: ILook, face: TFace, damageStage: number }

const drawFace = ({ look: { skin }, face, damageStage }: IHead) => {
  if (face === 'furious') return furiousFace()
  if (damageStage === 2) return dyingFace()
  return sleepyEyes(skin, face === 'blink') + (face === 'talk' ? talkingMouth() : quietMouth())
}

const head = (options: IHead) => {
  const { look: { hoodie, skin, hair }, face, damageStage } = options
  return moved('translate(0,-146) scale(1.2)', [
    circle(0, 2, 60, hoodie, OUTLINE),
    `<ellipse cy="4" rx="44" ry="42" fill="${face === 'furious' ? ANGRY_SKIN : skin}" ${OUTLINE}/>`,
    shape('M-34,-22 Q-20,-46 4,-38 Q22,-46 34,-22 L20,-28 L10,-18 L-2,-29 L-14,-17 L-20,-28Z', hair, OUTLINE),
    drawFace(options),
    WOUNDS[damageStage](),
  ].join(''))
}

const torso = ({ hoodie }: ILook) => [
  shape('M-34,-96 Q0,-106 34,-96 L38,-30 Q0,-18 -38,-30Z', hoodie, OUTLINE),
  shape('M-17,-56 H17 L27,-40 V-29 Q0,-24 -27,-29 V-40Z', hoodie, outline(4)),
  line('M-10,-90 V-70 M10,-90 V-74', WHITE, 4),
  holdingArm(hoodie),
].join('')

const burntFigure = (look: ILook) => inGrey(standingLegs() + moved(`translate(0,${STANDING_HEIGHT})`, [
  armBehind(0, look.hoodie),
  torso(look),
  head({ look, face: 'calm', damageStage: 2 }),
  moved(`translate(${LAPTOP_X},-52)`, laptop(look.skin)),
  moved('translate(80,-60)', hand(look.skin)),
].join('')))

const BURNT_BOX = { x: -86, y: -246, width: 242, height: 260 }
export const headKey = (look: string, damageStage: number, face: TFace) => `head:${look}:${damageStage}:${face}`
export const torsoKey = (look: string) => `torso:${look}`
export const armKey = (look: string, frame: number) => `arm:${look}:${frame}`
export const handKey = (skin: string) => `hand:${skin}`
export const laptopKey = (skin: string, isFlashing: boolean) => `laptop:${skin}:${isFlashing}`
const HEAD_BOX = { x: -78, y: -222, width: 156, height: 156 }
const TORSO_BOX = { x: -46, y: -110, width: 124, height: 100 }
const ARM_BOX = { x: 4, y: -156, width: 106, height: 136 }
const HAND_BOX = { x: -14, y: -14, width: 28, height: 28 }
const LAPTOP_BOX = { x: -40, y: -72, width: 112, height: 98 }

const headTextures = (id: string, look: ILook) => [0, 1, 2]
  .flatMap(damageStage => FACES.map(face => ({ damageStage, face })))
  .filter(({ damageStage, face }) => damageStage < 2 || face === 'calm' || face === 'furious')
  .map(({ damageStage, face }) => ({ key: headKey(id, damageStage, face), svg: head({ look, face, damageStage }), box: HEAD_BOX }))

const skinTextures = (id: string, skin: string) => [
  { key: handKey(id), svg: hand(skin), box: HAND_BOX },
  { key: laptopKey(id, false), svg: laptop(skin), box: LAPTOP_BOX },
  { key: laptopKey(id, true), svg: laptop(skin, true), box: LAPTOP_BOX },
]

const lookTextures = ([id, look]: [string, ILook]) => [
  ...headTextures(id, look),
  { key: torsoKey(id), svg: torso(look), box: TORSO_BOX },
  ...Array.from({ length: ARM_FRAMES }, (_, frame) => ({
    key: armKey(id, frame),
    svg: armBehind(frame / (ARM_FRAMES - 1), look.hoodie),
    box: ARM_BOX,
  })),
  ...skinTextures(id, look.skin),
  ...burntTextures(id, burntFigure(look), BURNT_BOX),
]

export const crowdTextures = (): ITexture[] => [...Object.entries(LOOKS).flatMap(lookTextures), ...skinTextures('furious', ANGRY_SKIN)]
  .map(texture => ({ ...texture, scale: FIGURE_SCALE }))
