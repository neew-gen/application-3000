import { clamp, type IPoint } from '../geometry.ts'

export const RUN_FRAMES = 12
export const ARM_FRAMES = 7
const FULL_TURN = Math.PI * 2

export const mix = (from: number, to: number, share: number) => from + (to - from) * share
export const ease = (share: number) => {
  const clamped = clamp(share, 0, 1)
  return clamped * clamped * (3 - 2 * clamped)
}

export interface IFoot extends IPoint { angle: number }

const GROUND_SHARE = 0.45

const footAngleOnGround = (share: number) => {
  if (share < 0.2) return mix(-14, 0, share / 0.2)
  return share > 0.7 ? mix(0, 28, (share - 0.7) / 0.3) : 0
}

/** The foot lands in front, goes back under the body, leaves the ground by the toe and flies forward. */
export const footAt = (step: number): IFoot => {
  const phase = ((step % 1) + 1) % 1
  if (phase < GROUND_SHARE) {
    const share = phase / GROUND_SHARE
    return { x: mix(30, -32, share), y: 0, angle: footAngleOnGround(share) }
  }
  const share = (phase - GROUND_SHARE) / (1 - GROUND_SHARE)
  const angle = share < 0.3 ? mix(28, 58, share / 0.3) : mix(58, -14, ease((share - 0.3) / 0.7))
  return { x: mix(-32, 30, ease(share)), y: -30 * Math.sin(Math.PI * share ** 0.8), angle }
}

export const runFrame = (stepPhase: number) => Math.floor(stepPhase / FULL_TURN % 1 * RUN_FRAMES)
/** How high the body is over the straight legs. */
export const STANDING_HEIGHT = -13
export const runningHeight = (stepPhase: number) => STANDING_HEIGHT - Math.abs(Math.sin(stepPhase + 0.6)) * 5

interface ILimb { from: IPoint, to: IPoint, bone: number, side: 1 | -1 }

/** Two bones of the same length. Too far to reach: the limb is straight and ends earlier. */
export const bendLimb = ({ from, to, bone, side }: ILimb) => {
  const wanted = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const reach = Math.min(wanted, bone * 2 - 0.5)
  const directionX = (to.x - from.x) / wanted
  const directionY = (to.y - from.y) / wanted
  const height = Math.sqrt(bone ** 2 - reach ** 2 / 4) * side
  return {
    joint: { x: from.x + directionX * reach / 2 - directionY * height, y: from.y + directionY * reach / 2 + directionX * height },
    end: { x: from.x + directionX * reach, y: from.y + directionY * reach },
  }
}

const SHOULDER = { x: 24, y: -82 }
const KEYBOARD = { x: 80, y: -60 }
const RAISED = { x: 94, y: -142 }
export const ARM_BONE = 40

/** lift: 0 is on the keyboard, 1 is above the head. */
export const strikingArm = (lift: number) => {
  const to = { x: mix(KEYBOARD.x, RAISED.x, lift), y: mix(KEYBOARD.y, RAISED.y, lift) }
  return { from: SHOULDER, ...bendLimb({ from: SHOULDER, to, bone: ARM_BONE, side: 1 }) }
}

export const armFrame = (lift: number) => Math.round(clamp(lift, 0, 1) * (ARM_FRAMES - 1))

interface IThrowTiming { sinceThrow: number, untilThrow: number }

/** The hand goes up before the word flies out and comes down together with it. */
export const throwMotion = ({ sinceThrow, untilThrow }: IThrowTiming) => {
  const pace = clamp((sinceThrow + untilThrow) / 0.42, 0.4, 1)
  const isHitting = untilThrow > 0.24 * pace || untilThrow < 0
  const hitShare = isHitting ? 1 - ease((sinceThrow - 0.12 * pace) / (0.16 * pace)) : 0
  // Nobody to throw at: the raised hand goes down without a hit.
  const raisedShare = untilThrow < 0 ? 1 - ease(-untilThrow / 0.15) : ease((0.24 * pace - untilThrow) / (0.17 * pace))
  const snap = ease(sinceThrow / 0.045)
  return (rest: number, raised: number, hit: number) => hitShare > 0
    ? mix(rest, mix(raised, hit, snap), hitShare)
    : mix(rest, raised, raisedShare)
}

export const typingPose = (timing: IThrowTiming) => {
  const blend = throwMotion(timing)
  return {
    lift: blend(1 / (ARM_FRAMES - 1), 1, 0),
    lean: blend(0, -4, 4),
    laptopY: blend(-52, -55, -44),
    laptopAngle: blend(0, -3, 6),
    isFlashing: timing.sinceThrow < 0.13,
    isTalking: timing.sinceThrow < 0.14,
  }
}

export const REFUSING_BONE = 30
const THROWN_LIFT = 0.45
const REFUSING_SHOULDER = { x: 22, y: -80 }

/** The arm of the HR with a refusal, lift: 0 is down, 1 is swung over the head. The throw ends in between, far in front. */
export const refusingArm = (lift: number) => {
  const reach = 1 - Math.abs(lift - THROWN_LIFT) / (1 - THROWN_LIFT)
  const to = { x: 66 + 14 * Math.max(0, reach), y: mix(-54, -120, lift) }
  return { from: REFUSING_SHOULDER, ...bendLimb({ from: REFUSING_SHOULDER, to, bone: REFUSING_BONE, side: 1 }) }
}

export const refusingPose = (timing: IThrowTiming) => {
  const blend = throwMotion(timing)
  return {
    lift: blend(0, 1, THROWN_LIFT),
    lean: blend(0, -7, 8),
    hasRefusal: timing.sinceThrow > 0.3 || timing.sinceThrow < 0.03,
  }
}

const TURNS_GREY = 0.7
const CRUMBLES = 0.3
export const CRUMBLE_FRAMES = 5

/** Turns grey, cracks, crumbles from the top into a heap, and the laptop pops out of it. */
export const burnoutPose = (seconds: number) => {
  const crumbled = clamp((seconds - TURNS_GREY) / CRUMBLES, 0, 1)
  return {
    shake: seconds > 0.5 && crumbled === 0 ? Math.sin(seconds * 150) * 3 : 0,
    cracks: crumbled === 0 ? clamp(Math.ceil((seconds - 0.2) / 0.2), 0, 2) : 0,
    crumbleFrame: crumbled > 0 && crumbled < 1 ? Math.floor(crumbled * CRUMBLE_FRAMES) : undefined,
    isWhole: crumbled === 0,
    heap: ease(crumbled),
    keepsake: clamp((seconds - 0.98) / 0.16, 0, 1),
    dust: clamp((seconds - 0.95) / 0.45, 0, 1),
  }
}

const TOSS_SECONDS = 0.42
/** Where the hand is on its circle: 0 is far ahead, letting go, 0.5 is back near the body. */
export const tossPhase = ({ sinceThrow, untilThrow }: IThrowTiming) => {
  const pace = clamp((sinceThrow + untilThrow) / TOSS_SECONDS, 0.4, 1)
  const seconds = TOSS_SECONDS * pace
  if (untilThrow < 0) return Math.max(0.5, 1 + untilThrow / seconds)
  if (untilThrow < seconds / 2) return 1 - untilThrow / seconds
  return Math.min(0.5, sinceThrow / seconds)
}

/** rise: how much higher the hand is ahead than near the body, arc: how wide the circle is. */
export interface IToss { height: number, rise: number, arc: number }
export const SHORT_BONE = 30
const TOSSING_SHOULDER = { x: 22, y: -80 }

export const tossAhead = (phase: number) => (1 + Math.cos(phase * FULL_TURN)) / 2
export const tossingArm = ({ height, rise, arc }: IToss, phase: number) => {
  const ahead = tossAhead(phase)
  const to = { x: 62 + ahead * 18, y: height - ahead * rise + Math.sin(phase * FULL_TURN) * arc }
  return { from: TOSSING_SHOULDER, ...bendLimb({ from: TOSSING_SHOULDER, to, bone: SHORT_BONE, side: 1 }) }
}

/** The laptop throws by itself, the owner is only shaken by it. */
export const recoilPose = (timing: IThrowTiming) => {
  const blend = throwMotion(timing)
  return { laptopX: blend(74, 80, 62), laptopAngle: blend(0, 3, -13), lean: blend(1, 3, -9), isFlashing: timing.sinceThrow < 0.16 }
}
