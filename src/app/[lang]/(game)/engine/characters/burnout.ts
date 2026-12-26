import type { ITexture } from '../textures.ts'
import { CRUMBLE_FRAMES } from './motion.ts'
import { ashCrumb } from './parts.ts'

type TBox = ITexture['box']

const CRUMB_PLACES = [-52, -26, -4, 20, 44]

const crumbling = (figure: string, frame: number, box: TBox) => {
  const share = (frame + 0.5) / CRUMBLE_FRAMES
  const top = -250 + share * 250
  const tornEdge = `M-170,${top} l28,14 28,-16 28,18 28,-14 28,16 28,-18 28,14 28,-12 28,16 28,-14 60,8 V20 H-170Z`
  const crumbs = CRUMB_PLACES.map((x, i) => ({ x, y: top + 18 + (share * 5 + i * 0.37) % 1 * 70, radius: 4 + i % 3 * 2 }))
    .filter(({ y }) => y < -8)
    .map(({ x, y, radius }) => ashCrumb(x, y, radius))
  const svg = `<clipPath id="rest"><path d="${tornEdge}"/></clipPath><g clip-path="url(#rest)">${figure}</g>${crumbs.join('')}`
  const y = Math.max(box.y, top - 8)
  return { svg, box: { ...box, y, height: box.y + box.height - y } }
}

export const burntKey = (look: string) => `burnt:${look}`
export const crumblingKey = (look: string, frame: number) => `burnt:${look}:${frame}`

/** The grey figure and how it falls apart. */
export const burntTextures = (look: string, figure: string, box: TBox) => [
  { key: burntKey(look), svg: figure, box },
  ...Array.from({ length: CRUMBLE_FRAMES }, (_, frame) => ({ key: crumblingKey(look, frame), ...crumbling(figure, frame, box) })),
]
