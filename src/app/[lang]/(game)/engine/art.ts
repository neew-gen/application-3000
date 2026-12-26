import { HEADER_BOXES, VIEW } from './config.ts'

export const INK = '#221c26'
const RED = '#e5303c'
export const YELLOW = '#ffd21f'
export const WHITE = '#fff'
export const OUTLINE = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`

export const line = (path: string, color = INK, width = 8) =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

export const shape = (path: string, fill: string, attributes = '') => `<path d="${path}" fill="${fill}" ${attributes}/>`

export const circle = (x: number, y: number, radius: number, fill: string, attributes = '') =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" ${attributes}/>`

export const rectangle = (x: number, y: number, width: number, height: number, fill: string, attributes = '') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" ${attributes}/>`

interface ILabel { x: number, y: number, text: string, size: number, fill?: string, anchor?: 'start' | 'middle', weight?: number }

export const label = ({ x, y, text, size, fill = INK, anchor = 'start', weight = 700 }: ILabel) =>
  `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-weight="${weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${text}</text>`

export type TDamageStage = 0 | 1 | 2
export type TDirection = 1 | -1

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
  ...Object.values(HEADER_BOXES).map(({ left, width }) => rectangle(left, 12, width, 56, INK, 'rx="12"')),
].join('')

/** Big enough to be read on the run. */
export const VACANCY_TEXT = { title: 30, note: 22, side: 22 }

interface IVacancyCard { width: number, height: number, title: string, note: string, siteColor: string }

export const vacancyCard = ({ width, height, title, note, siteColor }: IVacancyCard) => [
  rectangle(6, 8, width, height, '#c9cedb', 'rx="14"'),
  rectangle(0, 0, width, height, WHITE, `rx="14" ${OUTLINE}`),
  line(`M12,7 H${width - 12}`, siteColor, 8),
  label({ x: VACANCY_TEXT.side, y: 45, text: title, size: VACANCY_TEXT.title, fill: '#2b5fc4' }),
  label({ x: VACANCY_TEXT.side, y: 73, text: note, size: VACANCY_TEXT.note, fill: '#575b6b', weight: 400 }),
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
