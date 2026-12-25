import { VIEW } from './config.ts'

const INK = '#221c26'
const MOUTH = '#5c0d14'
const TONGUE = '#ff8aa0'
const RED = '#e5303c'
const YELLOW = '#ffd21f'
const WHITE = '#fff'
const OUTLINE = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`

const line = (path: string, color = INK, width = 8) =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

const shape = (path: string, fill: string, attributes = '') => `<path d="${path}" fill="${fill}" ${attributes}/>`

const circle = (x: number, y: number, radius: number, fill: string, attributes = '') =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" ${attributes}/>`

const rectangle = (x: number, y: number, width: number, height: number, fill: string, attributes = '') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" ${attributes}/>`

interface ILabel { x: number, y: number, text: string, size: number, fill?: string, anchor?: 'start' | 'middle', weight?: number }

const label = ({ x, y, text, size, fill = INK, anchor = 'start', weight = 700 }: ILabel) =>
  `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-weight="${weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${text}</text>`

const limb = (path: string, color: string, width: number) => line(path, INK, width + 7) + line(path, color, width)

const HAIR = {
  mop: (color: string) => shape('M-33,-6 Q-36,-42 0,-40 Q34,-42 32,-6 Q18,-24 -33,-6Z', color),
  spikes: (color: string) => shape('M-33,-6 L-40,-32 L-24,-28 L-18,-52 L-2,-34 L12,-54 L18,-32 L36,-40 L32,-6 Q4,-26 -33,-6Z', color),
  long: (color: string) => shape('M-30,34 Q-46,-40 0,-40 Q46,-40 32,34 L26,-8 Q0,-26 -24,-8Z', color),
  bald: (color: string) => line('M-6,-34 q-4,-14 -12,-14 M2,-34 q2,-14 8,-18', color, 4),
  bun: (color: string) => circle(0, -44, 13, color) + shape('M-33,-6 Q-36,-40 0,-38 Q34,-40 32,-6 Q0,-28 -33,-6Z', color),
}

interface IApplicantLook { hair: keyof typeof HAIR, skin: string, hairColor: string, background: string }

export const LOOKS: IApplicantLook[] = [
  { hair: 'mop', skin: '#f0b98f', hairColor: '#5b3420', background: '#9fc0dc' },
  { hair: 'spikes', skin: '#8f5a3a', hairColor: '#221c26', background: '#f0c98a' },
  { hair: 'long', skin: '#ffd9bd', hairColor: '#d9a53a', background: '#b9d8b4' },
  { hair: 'bald', skin: '#c98a5a', hairColor: '#221c26', background: '#e8b4b8' },
  { hair: 'bun', skin: '#f5cba6', hairColor: '#8c3a20', background: '#c5b8e0' },
  { hair: 'spikes', skin: '#ffd0ac', hairColor: '#c9502a', background: '#9ed3cf' },
]

const sadEye = (x: number, y: number, radius: number) => {
  const lidRadius = radius + 1
  const eyelid = `M${x - radius - 1},${y + 1} A${lidRadius},${lidRadius} 0 0 1 ${x + radius + 1},${y + 1}Z`
  return circle(x, y, radius, WHITE) + circle(x, y + radius * 0.45, radius * 0.32, INK) + shape(eyelid, '#a99a8b')
}

const sadEyes = () => sadEye(-12, -5, 12) + sadEye(14, -8, 9)

const cheerfulEyes = () => [
  circle(-12, -5, 12, WHITE),
  circle(14, -8, 9, WHITE),
  circle(-17, -1, 4.2, INK),
  circle(17, -12, 3.4, INK),
].join('')

const sadMouthWithTear = () => line('M-10,24 Q2,12 14,24', MOUTH, 5) + shape('M-16,6 q-8,14 0,18 q8,-4 0,-18Z', '#58b4e8')

const laughingMouth = () => [
  shape('M-18,9 Q2,0 22,9 Q22,40 2,40 Q-18,40 -18,9Z', MOUTH),
  rectangle(-8, 5, 8, 10, WHITE),
  rectangle(6, 5, 8, 9, WHITE),
  shape('M-4,26 h13 v20 q-6,7 -13,0Z', TONGUE),
].join('')

const applicantFace = ({ hair, skin, hairColor }: IApplicantLook, isSad: boolean) => [
  `<ellipse rx="31" ry="35" fill="${isSad ? '#c9b9a8' : skin}"/>`,
  HAIR[hair](hairColor),
  isSad ? sadEyes() : cheerfulEyes(),
  isSad ? sadMouthWithTear() : laughingMouth(),
].join('')

export type TDamageStage = 0 | 1 | 2
export type TDirection = 1 | -1

const SHEET_OUTLINES = [
  'M-66,-238 L38,-238 L66,-210 L66,-44 L-66,-44Z',
  'M-68,-236 L36,-240 L64,-212 L60,-140 L68,-48 L0,-42 L-64,-48 L-60,-140Z',
  'M-62,-226 L-28,-234 L-6,-222 L34,-230 L60,-208 L54,-150 L66,-98 L54,-50 L20,-42 L-12,-52 L-54,-42 L-64,-100 L-54,-160Z',
]
const WHITE_PAPER = [WHITE, '#f3f0e8', '#ddd7c9']
const YELLOW_PAPER = ['#ffe45c', '#eed560', '#cdbd77']

const foldedCorner = (isYellow: boolean) => shape('M38,-238 V-210 H66Z', isYellow ? '#d9b92e' : '#cfd3dc', OUTLINE)

const creases = (isSad: boolean) => {
  const deepCreases = isSad ? ' M-28,-234 L-40,-204 M54,-50 L34,-76' : ''
  return line(`M-60,-140 L-30,-128 M60,-140 L40,-150${deepCreases}`, '#b5ae9d', 4)
}

const photo = (look: IApplicantLook, isSad: boolean, direction: TDirection) => {
  const frame = rectangle(-44, -226, 80, 90, isSad ? '#a9adb0' : look.background, OUTLINE)
  const shoulders = shape('M-36,-139 Q-32,-156 -4,-156 Q24,-156 28,-139Z', '#39445c')
  const face = `<g transform="translate(-4,-185) scale(${0.92 * direction},.92)">${applicantFace(look, isSad)}</g>`
  return `<g transform="translate(-8,${isSad ? 8 : 0})">${frame}${shoulders}${face}</g>`
}

const rejectionStamp = (text: string) => {
  const background = rectangle(-46, -16, 92, 32, WHITE, 'opacity=".85"')
  const border = rectangle(-46, -16, 92, 32, 'none', 'stroke="#d6212f" stroke-width="5" rx="4"')
  const words = label({ x: 0, y: 8, text, size: 22, fill: '#d6212f', anchor: 'middle' })
  return `<g transform="translate(16,-146) rotate(-14)">${background}${border}${words}</g>`
}

interface ISheet {
  look: IApplicantLook
  damageStage: TDamageStage
  lines: [string, string]
  direction: TDirection
  stamp: string
  isYellow: boolean
}

export const sheet = ({ look, damageStage, lines, direction, stamp, isYellow }: ISheet) => {
  const isSad = damageStage === 2
  const paper = isYellow ? YELLOW_PAPER : WHITE_PAPER
  const firstLineY = isSad ? -92 : -108
  return [
    shape(SHEET_OUTLINES[damageStage], paper[damageStage], OUTLINE),
    damageStage === 0 ? foldedCorner(isYellow) : creases(isSad),
    photo(look, isSad, direction),
    ...lines.map((text, index) => label({ x: 0, y: firstLineY + index * 21, text, size: 18, anchor: 'middle' })),
    isSad ? rejectionStamp(stamp) : '',
  ].join('')
}

const armWithHand = (path: string, handX: number, handY: number) => line(path) + circle(handX, handY, 9, WHITE, OUTLINE)

export const laptopArm = () => {
  const laptop = shape('M64,-74 h54 v9 h-54Z M110,-72 l20,-44 l9,4 l-20,44Z', '#aab2c0')
  return `<g ${OUTLINE}>${laptop}</g>${armWithHand('M60,-120 Q94,-118 88,-80', 88, -78)}`
}

export const wavingArm = () => armWithHand('M-64,-130 Q-98,-146 -92,-188', -92, -192)

const LEGS = {
  stand: 'M-22,-46 V-8 h14 M22,-46 V-8 h14',
  runA: 'M-24,-46 L-44,-10 h12 M24,-46 L40,-8 h14',
  runB: 'M-24,-46 L-6,-8 h14 M24,-46 L6,-22 l-14,4',
  jump: 'M-24,-44 Q-52,-34 -50,-10 h12 M24,-44 Q56,-40 48,-12 h14',
}
export type TLegsPose = keyof typeof LEGS
export const LEGS_POSES = Object.keys(LEGS) as TLegsPose[]
export const legs = (pose: TLegsPose) => line(LEGS[pose])

export const crumpledSheet = () => [
  shape('M-74,-50 L-62,-92 L-32,-98 L-14,-122 L18,-108 L50,-116 L74,-76 L64,-34 L26,-8 L-22,0 L-60,-14Z', '#cfc8b8', OUTLINE),
  line('M-62,-92 L-38,-70 L-74,-50 M50,-116 L42,-82 L74,-76 M-22,0 L-16,-24 L-60,-14', '#a39b89', 4),
  line('M-28,-78 l16,16 m0,-16 l-16,16 M14,-80 l16,16 m0,-16 l-16,16', INK, 6),
  shape('M-8,-36 q10,-12 22,0 v10 h-22Z', MOUTH, OUTLINE),
].join('')

const HR_SKIN_BY_REDNESS = ['#f3c19c', '#f3a688', '#f28a72', '#f0664f', '#ee3b2f']
const HR_SUIT = '#4a5578'
const HR_HAIR = '#5c2f1c'
const HR_HEADSET = '#2a2f45'
const HR_FEET = { stand: [-15, 15], runA: [-30, 26], runB: [-2, 4] }
export type THrPose = keyof typeof HR_FEET
export const HR_POSES = Object.keys(HR_FEET) as THrPose[]

const steamFromEars = () => {
  const clouds = [[-54, -104, 9], [-67, -114, 12], [62, -104, 9], [75, -114, 12]]
  return `<g fill="#fff" opacity=".95">${clouds.map(([x, y, radius]) => circle(x, y, radius, WHITE)).join('')}</g>`
}

const hrLeg = (footX: number) => {
  const shoe = `<ellipse cx="${footX + 4}" cy="-4" rx="12" ry="6" fill="#1b1720" stroke="${INK}" stroke-width="4"/>`
  return limb(`M${Math.sign(footX) * 9},-22 L${footX},-5`, HR_HEADSET, 11) + shoe
}

const hrLeftArm = (skin: string) => limb('M-15,-48 Q-44,-50 -58,-30', HR_SUIT, 10) + circle(-59, -29, 7, skin, OUTLINE)

const hrRightArm = (skin: string, hasOffer: boolean) => hasOffer
  ? limb('M16,-48 Q52,-66 50,-112', HR_SUIT, 10) + circle(50, -114, 7, skin, OUTLINE)
  : limb('M15,-48 Q44,-50 58,-30', HR_SUIT, 10) + circle(59, -29, 7, skin, OUTLINE)

const hrSuit = () => [
  shape('M-20,-55 Q0,-62 20,-55 L23,-20 Q0,-12 -23,-20 Z', HR_SUIT),
  shape('M-8,-57 L0,-38 L8,-57 Z', WHITE),
  shape('M0,-52 L-4,-36 L0,-28 L4,-36 Z', '#ffc857', 'stroke-width="2.5"'),
].join('')

const hrHead = (skin: string) => [
  shape('M-38,-70 C-52,-140 52,-140 38,-70 Z', HR_HAIR),
  `<ellipse cy="-87" rx="38" ry="35" fill="${skin}"/>`,
  shape('M-37,-92 C-34,-134 36,-134 37,-92 C20,-112 -4,-114 -37,-92 Z', HR_HAIR),
  '<path d="M-40,-88 C-42,-140 42,-140 40,-88" stroke-width="6"/>',
  rectangle(-46, -98, 12, 22, HR_HEADSET, 'rx="5"'),
  rectangle(34, -98, 12, 22, HR_HEADSET, 'rx="5"'),
  '<ellipse cx="-13" cy="-90" rx="10" ry="9" fill="#fff"/><ellipse cx="13" cy="-90" rx="10" ry="9" fill="#fff"/>',
].join('')

const angryBrowsAndMouth = () => [
  '<path d="M-27,-105 L-5,-97 M27,-105 L5,-97" stroke-width="6"/>',
  shape('M-19,-70 Q0,-80 19,-70 Q21,-55 0,-55 Q-21,-55 -19,-70 Z', '#6d1026'),
].join('')

const calmBrowsAndMouth = (isSmiling: boolean) => [
  '<path d="M-24,-103 L-6,-105 M24,-103 L6,-105" stroke-width="5"/>',
  `<path d="M-12,-66 Q0,${isSmiling ? -60 : -70} 12,-66" stroke-width="5"/>`,
].join('')

const hrPupilsAndBadge = () => [
  circle(-11, -88, 3, INK),
  circle(11, -88, 3, INK),
  rectangle(7, -40, 17, 12, WHITE, `rx="2" stroke="${INK}" stroke-width="2.5"`),
  label({ x: 15.5, y: -31, text: 'HR', size: 8, anchor: 'middle', weight: 900 }),
].join('')

export const hr = (redness: number, hasOffer: boolean, pose: THrPose) => {
  const skin = HR_SKIN_BY_REDNESS[redness]
  return [
    redness === 4 ? steamFromEars() : '',
    ...HR_FEET[pose].map(hrLeg),
    hrLeftArm(skin),
    `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">`,
    hrSuit(),
    hrHead(skin),
    redness >= 2 ? angryBrowsAndMouth() : calmBrowsAndMouth(redness === 0),
    '</g>',
    hrPupilsAndBadge(),
    hrRightArm(skin, hasOffer),
  ].join('')
}

const OFFER_RAYS = 'M0,-46 L8,-32 L24,-38 L22,-22 L40,-18 L30,-2 L40,14 L22,16 L20,30 '
  + 'L4,24 L-8,34 L-14,20 L-32,22 L-28,6 L-44,-4 L-28,-14 L-32,-30 L-14,-28 Z'

export const offer = (text: string) => [
  shape(OFFER_RAYS, '#ffe27a'),
  rectangle(-31, -19, 62, 38, '#ffc02e', `rx="4" ${OUTLINE}`),
  line('M-31,-17 L0,3 L31,-17', INK, 3),
  label({ x: 0, y: 14, text, size: 11, anchor: 'middle', weight: 900 }),
].join('')

/** A card with an arrow up: one more level. */
export const benefits = () => [
  rectangle(-29, -61, 58, 66, YELLOW, `rx="9" ${OUTLINE}`),
  shape('M0,-55 L20,-34 H9 V-22 H-9 V-34 H-20 Z', WHITE, OUTLINE),
  label({ x: 0, y: -1, text: '+1', size: 21, anchor: 'middle', weight: 900 }),
].join('')

export const bubbleWidth = (text: string) => Math.round(text.length * 12.2 + 40)

export const bubble = (text: string, isRed: boolean, tailSide: TDirection) => {
  const width = bubbleWidth(text)
  const tailX = tailSide * (width / 2 - 30)
  const fill = isRed ? RED : WHITE
  return [
    shape(`M${tailX - 13},14 L${tailX + tailSide * 22},42 L${tailX + 13},14Z`, fill, OUTLINE),
    rectangle(-width / 2, -23, width, 44, fill, `rx="18" ${OUTLINE}`),
    rectangle(tailX - 9, 8, 18, 10, fill),
    label({ x: 0, y: 7, text, size: 20, fill: isRed ? WHITE : INK, anchor: 'middle' }),
  ].join('')
}

export const playerArrow = () => shape('M-16,-22 H16 L0,0Z', YELLOW, OUTLINE)
export const offerPointer = () => shape('M34,0 L4,-22 L4,22Z', YELLOW, OUTLINE)

export const header = (siteName: string, siteColor: string) => [
  rectangle(0, 0, VIEW.width, VIEW.header, siteColor),
  line(`M0,${VIEW.header} H${VIEW.width}`, INK, 5),
  label({ x: 40, y: 54, text: siteName, size: 38, fill: WHITE, weight: 900 }),
  rectangle(740, 12, 120, 56, INK, 'rx="12"'),
].join('')

interface IVacancyCard { width: number, height: number, title: string, note: string, siteColor: string }

export const vacancyCard = ({ width, height, title, note, siteColor }: IVacancyCard) => [
  rectangle(6, 8, width, height, '#c9cedb', 'rx="14"'),
  rectangle(0, 0, width, height, WHITE, `rx="14" ${OUTLINE}`),
  line(`M12,7 H${width - 12}`, siteColor, 8),
  label({ x: 22, y: 46, text: title, size: 23, fill: '#2b5fc4' }),
  label({ x: 22, y: 72, text: note, size: 15, fill: '#6d7080', weight: 400 }),
].join('')

const FORM_QUESTIONS = 20

const formQuestion = (index: number) => {
  const x = index < FORM_QUESTIONS / 2 ? -52 : 4
  const y = -122 + (index % (FORM_QUESTIONS / 2)) * 12
  const checkbox = `<rect x="${x}" y="${y}" width="7" height="7" fill="#fff" stroke="#221c26" stroke-width="1.5"/>`
  return `${checkbox}<rect x="${x + 12}" y="${y + 2}" width="${28 + (index * 7) % 9}" height="3" fill="#8d8798"/>`
}

export const testTaskForm = (title: string) => [
  '<rect x="-62" y="-164" width="124" height="164" rx="6" fill="#fff" stroke="#221c26" stroke-width="5"/>',
  '<path d="M-60 -158h120v26h-120z" fill="#e5303c"/>',
  `<text x="0" y="-140" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="14" fill="#fff">${title}</text>`,
  ...Array.from({ length: FORM_QUESTIONS }, (_, index) => formQuestion(index)),
].join('')
