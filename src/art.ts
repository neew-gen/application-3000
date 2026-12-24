import { VIEW } from './config.ts'

/** Smooth vector art as SVG strings. Figures stand on (0, 0) and look to the right. */
const INK = '#221c26', MOUTH = '#5c0d14', TONGUE = '#ff8aa0', RED = '#e5303c'
const O = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`

const line = (d: string, color = INK, width = 8) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const shape = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const dot = (x: number, y: number, r: number, fill: string, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`
const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`
const word = (x: number, y: number, value: string, size: number, fill = INK, anchor = 'start', weight = 700) =>
  `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-weight="${weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${value}</text>`
const limb = (d: string, color: string, width: number) => line(d, INK, width + 7) + line(d, color, width)

const HAIR = {
  mop: (c: string) => shape('M-33,-6 Q-36,-42 0,-40 Q34,-42 32,-6 Q18,-24 -33,-6Z', c),
  spikes: (c: string) => shape('M-33,-6 L-40,-32 L-24,-28 L-18,-52 L-2,-34 L12,-54 L18,-32 L36,-40 L32,-6 Q4,-26 -33,-6Z', c),
  long: (c: string) => shape('M-30,34 Q-46,-40 0,-40 Q46,-40 32,34 L26,-8 Q0,-26 -24,-8Z', c),
  bald: (c: string) => line('M-6,-34 q-4,-14 -12,-14 M2,-34 q2,-14 8,-18', c, 4),
  bun: (c: string) => dot(0, -44, 13, c) + shape('M-33,-6 Q-36,-40 0,-38 Q34,-40 32,-6 Q0,-28 -33,-6Z', c),
}
interface Look { hair: keyof typeof HAIR, skin: string, color: string, bg: string }
export const LOOKS: Look[] = [
  { hair: 'mop', skin: '#f0b98f', color: '#5b3420', bg: '#9fc0dc' }, { hair: 'spikes', skin: '#8f5a3a', color: '#221c26', bg: '#f0c98a' }, { hair: 'long', skin: '#ffd9bd', color: '#d9a53a', bg: '#b9d8b4' },
  { hair: 'bald', skin: '#c98a5a', color: '#221c26', bg: '#e8b4b8' }, { hair: 'bun', skin: '#f5cba6', color: '#8c3a20', bg: '#c5b8e0' }, { hair: 'spikes', skin: '#ffd0ac', color: '#c9502a', bg: '#9ed3cf' },
]

const face = ({ hair, skin, color }: Look, sad: boolean) => {
  const eyes = sad
    ? [[-12, -5, 12], [14, -8, 9]].map(([x, y, r]) => dot(x, y, r, '#fff') + dot(x, y + r * 0.45, r * 0.32, INK) + shape(`M${x - r - 1},${y + 1} A${r + 1},${r + 1} 0 0 1 ${x + r + 1},${y + 1}Z`, '#a99a8b')).join('')
    : dot(-12, -5, 12, '#fff') + dot(14, -8, 9, '#fff') + dot(-17, -1, 4.2, INK) + dot(17, -12, 3.4, INK)
  const mouth = sad ? line('M-10,24 Q2,12 14,24', MOUTH, 5) + shape('M-16,6 q-8,14 0,18 q8,-4 0,-18Z', '#58b4e8')
    : shape('M-18,9 Q2,0 22,9 Q22,40 2,40 Q-18,40 -18,9Z', MOUTH) + rect(-8, 5, 8, 10, '#fff') + rect(6, 5, 8, 9, '#fff') + shape('M-4,26 h13 v20 q-6,7 -13,0Z', TONGUE)
  return `<ellipse rx="31" ry="35" fill="${sad ? '#c9b9a8' : skin}"/>${HAIR[hair](color)}${eyes}${mouth}`
}

const stampMark = (x: number, y: number, angle: number) => `<g transform="translate(${x},${y}) rotate(${angle})">${rect(-46, -16, 92, 32, '#fff', 'opacity=".85"')}${rect(-46, -16, 92, 32, 'none', 'stroke="#d6212f" stroke-width="5" rx="4"')}${word(0, 8, 'ОТКАЗ', 22, '#d6212f', 'middle')}</g>`

/** The sheet with the photo. dir mirrors only the face, so the words stay readable. */
export const sheet = (look: Look, stage: 0 | 1 | 2, lines: [string, string], dir: 1 | -1, yellow = false) => {
  const sad = stage === 2
  const outline = ['M-66,-238 L38,-238 L66,-210 L66,-44 L-66,-44Z', 'M-68,-236 L36,-240 L64,-212 L60,-140 L68,-48 L0,-42 L-64,-48 L-60,-140Z',
    'M-62,-226 L-28,-234 L-6,-222 L34,-230 L60,-208 L54,-150 L66,-98 L54,-50 L20,-42 L-12,-52 L-54,-42 L-64,-100 L-54,-160Z'][stage]
  const paper = (yellow ? ['#ffe45c', '#eed560', '#cdbd77'] : ['#fff', '#f3f0e8', '#ddd7c9'])[stage]
  return shape(outline, paper, O) + (stage ? line('M-60,-140 L-30,-128 M60,-140 L40,-150' + (sad ? ' M-28,-234 L-40,-204 M54,-50 L34,-76' : ''), '#b5ae9d', 4) : shape('M38,-238 V-210 H66Z', yellow ? '#d9b92e' : '#cfd3dc', O))
    + `<g transform="translate(-8,${sad ? 8 : 0})">${rect(-44, -226, 80, 90, sad ? '#a9adb0' : look.bg, O)}${shape('M-36,-139 Q-32,-156 -4,-156 Q24,-156 28,-139Z', '#39445c')}<g transform="translate(-4,-185) scale(${0.92 * dir},.92)">${face(look, sad)}</g></g>`
    + lines.map((value, i) => word(0, -108 + i * 21 + (sad ? 16 : 0), value, 18, INK, 'middle')).join('') + (sad ? stampMark(16, -146, -14) : '')
}
const hand = (d: string, x: number, y: number) => line(d) + dot(x, y, 9, '#fff', O)
export const laptopArm = () => `<g ${O}>${shape('M64,-74 h54 v9 h-54Z M110,-72 l20,-44 l9,4 l-20,44Z', '#aab2c0')}</g>` + hand('M60,-120 Q94,-118 88,-80', 88, -78)
export const wavingArm = () => hand('M-64,-130 Q-98,-146 -92,-188', -92, -192)
export const LEGS = { stand: 'M-22,-46 V-8 h14 M22,-46 V-8 h14', runA: 'M-24,-46 L-44,-10 h12 M24,-46 L40,-8 h14', runB: 'M-24,-46 L-6,-8 h14 M24,-46 L6,-22 l-14,4', jump: 'M-24,-44 Q-52,-34 -50,-10 h12 M24,-44 Q56,-40 48,-12 h14' }
export const legs = (pose: keyof typeof LEGS) => line(LEGS[pose])
export const ball = () => shape('M-74,-50 L-62,-92 L-32,-98 L-14,-122 L18,-108 L50,-116 L74,-76 L64,-34 L26,-8 L-22,0 L-60,-14Z', '#cfc8b8', O) + line('M-62,-92 L-38,-70 L-74,-50 M50,-116 L42,-82 L74,-76 M-22,0 L-16,-24 L-60,-14', '#a39b89', 4)
  + line('M-28,-78 l16,16 m0,-16 l-16,16 M14,-80 l16,16 m0,-16 l-16,16', INK, 6) + shape('M-8,-36 q10,-12 22,0 v10 h-22Z', MOUTH, O)

/** Faces from calm to red, see redness() in rules.ts. */
const HR_SKIN = ['#f3c19c', '#f3a688', '#f28a72', '#f0664f', '#ee3b2f']
export const hr = (mood: number, hold: boolean, legsPose: 'stand' | 'runA' | 'runB') => {
  const skin = HR_SKIN[mood], angry = mood >= 2, suit = '#4a5578'
  const feet = { stand: [-15, 15], runA: [-30, 26], runB: [-2, 4] }[legsPose]
  const steam = mood === 4 ? `<g fill="#fff" opacity=".95">${dot(-54, -104, 9, '#fff')}${dot(-67, -114, 12, '#fff')}${dot(62, -104, 9, '#fff')}${dot(75, -114, 12, '#fff')}</g>` : ''
  const arm = hold ? limb('M16,-48 Q52,-66 50,-112', suit, 10) + dot(50, -114, 7, skin, `${O}`) : limb('M15,-48 Q44,-50 58,-30', suit, 10) + dot(59, -29, 7, skin, O)
  return steam + feet.map(x => limb(`M${Math.sign(x) * 9},-22 L${x},-5`, '#2a2f45', 11) + `<ellipse cx="${x + 4}" cy="-4" rx="12" ry="6" fill="#1b1720" stroke="${INK}" stroke-width="4"/>`).join('')
    + limb('M-15,-48 Q-44,-50 -58,-30', suit, 10) + dot(-59, -29, 7, skin, O)
    + `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">` + shape('M-20,-55 Q0,-62 20,-55 L23,-20 Q0,-12 -23,-20 Z', suit) + shape('M-8,-57 L0,-38 L8,-57 Z', '#fff') + shape('M0,-52 L-4,-36 L0,-28 L4,-36 Z', '#ffc857', 'stroke-width="2.5"')
    + shape('M-38,-70 C-52,-140 52,-140 38,-70 Z', '#5c2f1c') + `<ellipse cy="-87" rx="38" ry="35" fill="${skin}"/>` + shape('M-37,-92 C-34,-134 36,-134 37,-92 C20,-112 -4,-114 -37,-92 Z', '#5c2f1c')
    + '<path d="M-40,-88 C-42,-140 42,-140 40,-88" stroke-width="6"/>' + rect(-46, -98, 12, 22, '#2a2f45', 'rx="5"') + rect(34, -98, 12, 22, '#2a2f45', 'rx="5"')
    + `<ellipse cx="-13" cy="-90" rx="10" ry="9" fill="#fff"/><ellipse cx="13" cy="-90" rx="10" ry="9" fill="#fff"/>`
    + (angry ? '<path d="M-27,-105 L-5,-97 M27,-105 L5,-97" stroke-width="6"/>' : '<path d="M-24,-103 L-6,-105 M24,-103 L6,-105" stroke-width="5"/>')
    + (angry ? shape('M-19,-70 Q0,-80 19,-70 Q21,-55 0,-55 Q-21,-55 -19,-70 Z', '#6d1026') : `<path d="M-12,-66 Q0,${mood ? -70 : -60} 12,-66" stroke-width="5"/>`) + '</g>'
    + dot(-11, -88, 3, INK) + dot(11, -88, 3, INK) + rect(7, -40, 17, 12, '#fff', `rx="2" stroke="${INK}" stroke-width="2.5"`) + word(15.5, -31, 'HR', 8, INK, 'middle', 900) + arm
}

export const offer = () => shape('M0,-46 L8,-32 L24,-38 L22,-22 L40,-18 L30,-2 L40,14 L22,16 L20,30 L4,24 L-8,34 L-14,20 L-32,22 L-28,6 L-44,-4 L-28,-14 L-32,-30 L-14,-28 Z', '#ffe27a') + rect(-31, -19, 62, 38, '#ffc02e', `rx="4" ${O}`) + line('M-31,-17 L0,3 L31,-17', INK, 3) + word(0, 14, 'ОФФЕР', 11, INK, 'middle', 900)

export const bubbleWidth = (text: string) => Math.round(text.length * 12.2 + 40)
/** tail: the side the words flew from. */
export const bubble = (text: string, red: boolean, tail: 1 | -1) => {
  const w = bubbleWidth(text), x = tail * (w / 2 - 30), fill = red ? RED : '#fff'
  return shape(`M${x - 13},14 L${x + tail * 22},42 L${x + 13},14Z`, fill, O) + rect(-w / 2, -23, w, 44, fill, `rx="18" ${O}`) + rect(x - 9, 8, 18, 10, fill) + word(0, 7, text, 20, red ? '#fff' : INK, 'middle')
}
export const arrow = () => shape('M-16,-22 H16 L0,0Z', '#ffd21f', O)

export const header = () => {
  const { width: W, header: H } = VIEW
  return rect(0, 0, W, H, RED) + line(`M0,${H} H${W}`, INK, 5) + word(40, 54, 'голова.ру', 38, '#fff', 'start', 900) + rect(740, 12, 120, 56, INK, 'rx="12"')
}
export const card = (w: number, h: number, title: string, note: string) => rect(6, 8, w, h, '#c9cedb', 'rx="14"') + rect(0, 0, w, h, '#fff', `rx="14" ${O}`) + line(`M12,7 H${w - 12}`, RED, 8)
  + word(22, 46, title, 23, '#2b5fc4') + word(22, 72, note, 15, '#6d7080', 'start', 400)
export const pointer = () => shape('M34,0 L4,-22 L4,22Z', '#ffd21f', O)

/** The test task of the HR: a form with twenty points. Stands on its (0, 0) point. */
export const form = () => {
  const lines = Array.from({ length: 20 }, (_, i) => {
    const x = i < 10 ? -52 : 4, y = -122 + (i % 10) * 12
    return `<rect x="${x}" y="${y}" width="7" height="7" fill="#fff" stroke="#221c26" stroke-width="1.5"/><rect x="${x + 12}" y="${y + 2}" width="${28 + (i * 7) % 9}" height="3" fill="#8d8798"/>`
  }).join('')
  return `<rect x="-62" y="-164" width="124" height="164" rx="6" fill="#fff" stroke="#221c26" stroke-width="5"/><path d="M-60 -158h120v26h-120z" fill="#e5303c"/><text x="0" y="-140" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="14" fill="#fff">Тестовое, 20 п.</text>${lines}`
}
