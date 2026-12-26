import type { TGameTexts } from '@/i18n/ru'
import type { IPoint } from '../../geometry.ts'
import { randomElement } from '../../random.ts'
import type { ITexture } from '../../textures.ts'
import { moved } from '../parts.ts'
import type { TContender } from './contender.ts'
import { TOKEN_KINDS, bill, businessCard, cardWidth, medal, token } from './things.ts'

/** Half of the size on the screen: whoever sees the thing fly by is not hit. */
interface IThrown { key: string, half: IPoint }

export const cardKey = (text: string) => `thrown:card:${text}`
const thrownTokenKey = (kind: number) => `thrown:token:${kind}`
const CARD_SCALE = 0.8
const TOKEN_SCALE = 1.6

const THROWN: Record<TContender, (texts: TGameTexts) => IThrown> = {
  nephew: () => ({ key: 'thrown:bill', half: { x: 36, y: 20 } }),
  careerist: ({ businessCards }) => {
    const text = randomElement(businessCards)
    return { key: cardKey(text), half: { x: cardWidth(text) / 2 * CARD_SCALE, y: 24 * CARD_SCALE } }
  },
  vibeCoder: () => ({ key: thrownTokenKey(Math.floor(Math.random() * TOKEN_KINDS)), half: { x: 24, y: 24 } }),
  goldenChild: () => ({ key: 'thrown:medal', half: { x: 24, y: 28 } }),
}
export const thrownBy = (contender: TContender, texts: TGameTexts) => THROWN[contender](texts)

/** Degrees after so many seconds in the air. */
const TURNS: Record<TContender, (seconds: number, side: number) => number> = {
  nephew: seconds => Math.sin(seconds * 9) * 24,
  careerist: (seconds, side) => side * seconds * 18,
  vibeCoder: seconds => Math.sin(seconds * 8) * 20,
  goldenChild: (seconds, side) => side * seconds * 420,
}
export const turnInFlight = (contender: TContender, seconds: number, side: number) => TURNS[contender](seconds, side)

export const thrownTextures = ({ businessCards, currency }: TGameTexts): ITexture[] => [
  { key: 'thrown:bill', svg: bill(currency), box: { x: -40, y: -24, width: 80, height: 48 }, scale: 1 },
  { key: 'thrown:medal', svg: medal(), box: { x: -27, y: -48, width: 54, height: 84 }, scale: 1 },
  ...Array.from({ length: TOKEN_KINDS }, (_, kind) => ({
    key: thrownTokenKey(kind),
    svg: moved(`scale(${TOKEN_SCALE})`, token(kind)),
    box: { x: -28, y: -28, width: 56, height: 56 },
    scale: 1,
  })),
  ...businessCards.map(text => ({
    key: cardKey(text),
    svg: businessCard(text),
    box: { x: -cardWidth(text) / 2 - 4, y: -28, width: cardWidth(text) + 8, height: 56 },
    scale: CARD_SCALE,
  })),
]
