import type { TGameTexts } from '@/i18n/ru'
import { CONTENDERS } from '../../config.ts'
import type { ITexture } from '../../textures.ts'
import { burntTextures } from '../burnout.ts'
import { bandage, bruise, plaster } from '../face.ts'
import { ARM_BONE, SHORT_BONE, STANDING_HEIGHT, bendLimb, tossingArm } from '../motion.ts'
import { FIGURE_SCALE, bentLimb, hand, inGrey, laptop, legsTextures, moved, outline, standingLegs } from '../parts.ts'
import { circle } from '../../art.ts'
import { CAREERIST } from './careerist.ts'
import type { IContender, IFaceLoop, IThrower, TContender } from './contender.ts'
import { GOLDEN_CHILD } from './goldenChild.ts'
import { makeNephew } from './nephew.ts'
import { TOKEN_KINDS, token } from './things.ts'
import { thrownTextures } from './thrown.ts'
import { VIBE_CODER, stinkOverAsh, stinkOverHead } from './vibeCoder.ts'

export const CONTENDER_SCALE = FIGURE_SCALE * CONTENDERS.scale
export const TOSS_FRAMES = 8
export const LAPTOP_FRAMES = 7
export const STINK_FRAMES = 8
export const LAPTOP_HEIGHT = -50
const LAPTOP_RANGE = { from: 62, to: 80 }

export const THROWERS: Record<Exclude<TContender, 'vibeCoder'>, IThrower> = {
  nephew: makeNephew(''),
  careerist: CAREERIST,
  goldenChild: GOLDEN_CHILD,
}

export const faceKey = (id: TContender, damageStage: number, frame: number | 'blink') => `contender-head:${id}:${damageStage}:${frame}`
export const contenderTorsoKey = (id: TContender, direction: number) => `contender-torso:${id}:${direction}`
export const holdingKey = (id: TContender, isDying: boolean) => `contender-holding:${id}:${isDying}`
export const tossingKey = (id: TContender, frame: number) => `contender-tossing:${id}:${frame}`
export const palmKey = (id: TContender) => `contender-palm:${id}`
export const heldKey = (id: TContender) => `contender-held:${id}`
export const keepsakeKey = (id: TContender) => `contender-keepsake:${id}`
export const typingArmKey = (side: 'near' | 'far', frame: number) => `vibe-arm:${side}:${frame}`
export const vibeLaptopKey = (isFlashing: boolean) => `vibe-laptop:${isFlashing}`
export const stinkKey = (place: 'head' | 'ash', frame: number) => `vibe-stink:${place}:${frame}`
export const tokenKey = (kind: number, isSpent = false) => `token:${kind}:${isSpent}`

export const frameOf = ({ frames, seconds }: Pick<IFaceLoop, 'frames' | 'seconds'>, time: number) => Math.floor(time / seconds % 1 * frames)
export const laptopFrame = (x: number) => Math.round((x - LAPTOP_RANGE.from) / (LAPTOP_RANGE.to - LAPTOP_RANGE.from) * (LAPTOP_FRAMES - 1))

const HEAD = 'translate(0,-146) scale(1.2)'
const HEAD_BOX = { x: -72, y: -230, width: 144, height: 150 }
const CRYING_HEAD_BOX = { x: -114, y: -230, width: 232, height: 172 }
const TORSO_BOX = { x: -56, y: -110, width: 112, height: 112 }
const HOLDING_BOX = { x: -110, y: -176, width: 112, height: 196 }
const TOSSING_BOX = { x: 2, y: -124, width: 106, height: 110 }
const SMALL_BOX = { x: -36, y: -40, width: 72, height: 80 }
const KEEPSAKE_BOX = { x: -66, y: -116, width: 156, height: 118 }
const BURNT_BOX = { x: -114, y: -250, width: 272, height: 266 }

const loopTextures = (loop: IFaceLoop, draw: (frame: number, svg: string) => Omit<ITexture, 'scale'>) =>
  Array.from({ length: loop.frames }, (_, frame) => draw(frame, loop.draw(frame / loop.frames)))

const dyingHead = ({ scalp, dyingTears }: IContender, face: string, turn: number) =>
  moved(HEAD, scalp + face + (dyingTears?.(turn) ?? bruise() + bandage()))

const headTextures = (id: TContender, contender: IContender) => {
  const { scalp, face, blink, dyingFace, dyingTears } = contender
  const living = [0, 1].flatMap(damageStage => {
    const wounds = damageStage ? bruise() + plaster() : ''
    const draw = (frame: number | 'blink', svg: string) =>
      ({ key: faceKey(id, damageStage, frame), svg: moved(HEAD, scalp + svg + wounds), box: HEAD_BOX })
    return [...loopTextures(face, draw), ...blink ? [draw('blink', blink)] : []]
  })
  const dying = loopTextures(dyingFace, (frame, svg) => ({
    key: faceKey(id, 2, frame),
    svg: dyingHead(contender, svg, frame / dyingFace.frames),
    box: dyingTears ? CRYING_HEAD_BOX : HEAD_BOX,
  }))
  return [...living, ...dying]
}

const cuffOf = ({ cuff, sleeve }: IThrower) => cuff ? circle(0, 0, cuff, sleeve, `stroke="#221c26" stroke-width="5"`) : ''
const palmOf = ({ cuff, skin }: IThrower) => cuff ? circle(3, 1, 7, skin, outline(3)) : hand(skin)

const HOLDING_SHOULDER = { x: -22, y: -78 }
const holdingArm = (thrower: IThrower, isDying: boolean) => {
  const { sleeve, armWidth, holding: { hand: to, side, thing } } = thrower
  const { joint, end } = bendLimb({ from: HOLDING_SHOULDER, to, bone: SHORT_BONE, side })
  return bentLimb({ from: HOLDING_SHOULDER, joint, end, color: sleeve, width: armWidth })
    + moved(`translate(${end.x},${end.y})`, cuffOf(thrower) + thing(isDying) + palmOf(thrower))
}

const tossingLimb = (thrower: IThrower, phase: number) => {
  const { from, joint, end } = tossingArm(thrower.toss, phase)
  return bentLimb({ from, joint, end, color: thrower.sleeve, width: thrower.armWidth }) + moved(`translate(${end.x},${end.y})`, cuffOf(thrower))
}

/** Around the shoulder: the briefcase swings on it. */
const holdingTextures = (id: TContender, thrower: IThrower) => [false, true].map(isDying => ({
  key: holdingKey(id, isDying),
  svg: moved(`translate(${-HOLDING_SHOULDER.x},${-HOLDING_SHOULDER.y})`, holdingArm(thrower, isDying)),
  box: { ...HOLDING_BOX, x: HOLDING_BOX.x - HOLDING_SHOULDER.x, y: HOLDING_BOX.y - HOLDING_SHOULDER.y },
}))

const throwerTextures = (id: TContender, thrower: IThrower) => [
  ...holdingTextures(id, thrower),
  ...Array.from({ length: TOSS_FRAMES }, (_, frame) => ({
    key: tossingKey(id, frame),
    svg: tossingLimb(thrower, frame / TOSS_FRAMES),
    box: TOSSING_BOX,
  })),
  { key: palmKey(id), svg: palmOf(thrower), box: SMALL_BOX },
  { key: heldKey(id), svg: thrower.held.svg, box: SMALL_BOX },
]

const burntBody = (contender: IContender, arms: { behind: string, front: string }) => {
  const head = dyingHead(contender, contender.dyingFace.draw(0.5), 0.5)
  const body = arms.behind + contender.torso(1) + head + arms.front
  return inGrey(standingLegs(contender.legwear) + moved(`translate(0,${STANDING_HEIGHT})`, body))
}

const burntThrower = (thrower: IThrower) => {
  const { end } = tossingArm(thrower.toss, 0.5)
  const holding = holdingArm(thrower, true)
  const tossing = tossingLimb(thrower, 0.5) + moved(`translate(${end.x},${end.y})`, palmOf(thrower))
  const { isOverHead } = thrower.holding
  return burntBody(thrower, { behind: isOverHead ? '' : holding, front: (isOverHead ? holding : '') + tossing })
}

const contenderTextures = (id: TContender, contender: IContender, burnt: string) => [
  ...legsTextures(id, contender.legwear),
  ...headTextures(id, contender),
  ...([1, -1] as const).map(direction => ({ key: contenderTorsoKey(id, direction), svg: contender.torso(direction), box: TORSO_BOX })),
  { key: keepsakeKey(id), svg: contender.keepsake, box: KEEPSAKE_BOX },
  ...burntTextures(id, burnt, BURNT_BOX),
]

const typingArm = (side: 'near' | 'far', laptopX: number) => {
  const from = side === 'near' ? HOLDING_SHOULDER : { x: 22, y: -80 }
  const to = side === 'near' ? { x: laptopX - 22, y: LAPTOP_HEIGHT + 10 } : { x: laptopX + 16, y: LAPTOP_HEIGHT + 11 }
  return bentLimb({ from, ...bendLimb({ from, to, bone: ARM_BONE, side: 1 }), color: VIBE_CODER.sleeve, width: 14 })
}
const vibeLaptop = (isFlashing: boolean) => laptop(VIBE_CODER.skin, isFlashing) + moved('translate(16,11)', hand(VIBE_CODER.skin))

const vibeTextures = () => {
  const burnt = burntBody(VIBE_CODER, {
    behind: typingArm('far', 74),
    front: typingArm('near', 74) + moved(`translate(74,${LAPTOP_HEIGHT})`, vibeLaptop(false)),
  })
  return [
    ...contenderTextures('vibeCoder', VIBE_CODER, burnt),
    ...(['near', 'far'] as const).flatMap(side => Array.from({ length: LAPTOP_FRAMES }, (_, frame) => ({
      key: typingArmKey(side, frame),
      svg: typingArm(side, LAPTOP_RANGE.from + frame / (LAPTOP_FRAMES - 1) * (LAPTOP_RANGE.to - LAPTOP_RANGE.from)),
      box: { x: -40, y: -96, width: 150, height: 96 },
    }))),
    ...[false, true].map(isFlashing => ({
      key: vibeLaptopKey(isFlashing),
      svg: vibeLaptop(isFlashing),
      box: { x: -40, y: -72, width: 112, height: 98 },
    })),
    ...Array.from({ length: STINK_FRAMES }, (_, frame) => [
      { key: stinkKey('head', frame), svg: stinkOverHead(frame / STINK_FRAMES), box: { x: -76, y: -276, width: 152, height: 56 } },
      { key: stinkKey('ash', frame), svg: stinkOverAsh(frame / STINK_FRAMES), box: { x: -84, y: -162, width: 170, height: 134 } },
    ]).flat(),
    ...Array.from({ length: TOKEN_KINDS }, (_, kind) => [false, true].map(isSpent => ({
      key: tokenKey(kind, isSpent),
      svg: isSpent ? inGrey(token(kind)) : token(kind),
      box: { x: -18, y: -18, width: 36, height: 36 },
    }))).flat(),
  ]
}

export const allContenderTextures = (texts: TGameTexts): ITexture[] => {
  const throwers = Object.entries({ ...THROWERS, nephew: makeNephew(texts.currency) }) as [TContender, IThrower][]
  const figures = [
    ...throwers.flatMap(([id, thrower]) => [...contenderTextures(id, thrower, burntThrower(thrower)), ...throwerTextures(id, thrower)]),
    ...vibeTextures(),
  ]
  return [...figures.map(texture => ({ ...texture, scale: CONTENDER_SCALE })), ...thrownTextures(texts)]
}
