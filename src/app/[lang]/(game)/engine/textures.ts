import type Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import * as art from './art.ts'
import { allContenderTextures } from './characters/contenders/textures.ts'
import { crowdTextures } from './characters/crowd.ts'
import { hrTextures } from './characters/hr.ts'
import { commonTextures } from './characters/parts.ts'
import { COMBOS } from './combos.ts'
import { PLATFORMS, VIEW } from './config.ts'
import type { TSkillName } from './arena/Skills.ts'
import { STICKER_BOX, stickerSvg } from './stickers/shapes.ts'
import { SKILL_STICKERS } from './stickers/skillStickers.ts'
import { HR_UPGRADES, UPGRADES, shoutOf } from './upgrades.ts'

/** The picture on a phone is 1600 pixels wide, as many as the game counts: bigger textures only take memory. */
const PIXEL_DENSITY = { computer: 2, phone: 1 }

interface IViewBox { x: number, y: number, width: number, height: number }
export interface ITexture { key: string, svg: string, box: IViewBox, scale: number }

const DIRECTIONS = [1, -1] as const
const placingByKey = new Map<string, { originX: number, originY: number, scale: number }>()

export const bubbleKey = (text: string, tailSide: number) => `bubble:${text}:${tailSide}`

export const skillKey = (name: TSkillName) => `skill:${name}`

export const place = (image: Phaser.GameObjects.Image, key: string) => {
  const { originX, originY, scale } = placingByKey.get(key)!
  return image.setTexture(key).setOrigin(originX, originY).setScale(scale)
}

const drawTexture = async (textures: Phaser.Textures.TextureManager, { key, svg, box, scale }: ITexture, density: number) => {
  const width = Math.ceil(box.width * scale * density)
  const height = Math.ceil(box.height * scale * density)
  const viewBox = `${box.x} ${box.y} ${box.width} ${box.height}`
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}">${svg}</svg>`

  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
  // Not addCanvas: it reads every picture back from the video card and keeps a copy, more than a second at the start.
  textures.create(key, [canvas], width, height)!.add('__BASE', 0, 0, 0, width, height)
  placingByKey.set(key, { originX: -box.x / box.width, originY: -box.y / box.height, scale: 1 / density })
}

const redPhrases = (texts: TGameTexts) => [
  ...texts.rage,
  ...HR_UPGRADES.map(({ id }) => shoutOf(id, texts, true)),
  texts.alreadyRed,
  texts.hrBack,
  texts.ignore,
  texts.filters,
  texts.task,
]

const whitePhrases = (texts: TGameTexts) => [
  ...texts.pitches,
  ...Object.values(texts.contenderShouts).flat(),
  ...texts.spam,
  ...UPGRADES.map(({ id }) => shoutOf(id, texts)),
  texts.hello,
  texts.hired,
  texts.burnt,
  texts.spamWarning,
  texts.directWarning,
  texts.sickLeave,
  texts.relocation,
  texts.direct,
  ...COMBOS.map(({ id }) => shoutOf(id, texts)),
  texts.lessEnvy,
  texts.moreExperience,
]

const bubbleTextures = (texts: TGameTexts): ITexture[] => {
  const red = new Set(redPhrases(texts))
  const phrases = [...new Set([...red, ...whitePhrases(texts)])]
  return phrases.flatMap(text => DIRECTIONS.map(tailSide => {
    const width = art.bubbleWidth(text) + 60
    return {
      key: bubbleKey(text, tailSide),
      svg: art.bubble(text, red.has(text), tailSide),
      box: { x: -width / 2, y: -28, width, height: 76 },
      scale: 1,
    }
  }))
}

const cardTextures = ({ vacancies, siteColor }: TGameTexts): ITexture[] => PLATFORMS.map(({ width, height }, index) => {
  const [title, note] = vacancies[index]
  return {
    key: `card:${index}`,
    svg: art.vacancyCard({ width, height, title, note, siteColor }),
    box: { x: -4, y: -4, width: width + 14, height: height + 16 },
    scale: 1,
  }
})

const skillTextures = (): ITexture[] => Object.entries(SKILL_STICKERS).map(([name, shapes]) => ({
  key: skillKey(name as TSkillName),
  svg: stickerSvg(shapes),
  box: STICKER_BOX,
  scale: 0.5,
}))

const singleTextures = (texts: TGameTexts): ITexture[] => [
  { key: 'offer', svg: art.offer(texts.offer), box: { x: -50, y: -52, width: 100, height: 92 }, scale: 0.95 },
  { key: 'benefits', svg: art.benefits(), box: { x: -40, y: -64, width: 80, height: 72 }, scale: 1.15 },
  { key: 'form', svg: art.testTaskForm(texts.taskTitle), box: { x: -66, y: -168, width: 132, height: 172 }, scale: 1 },
  { key: 'arrow', svg: art.playerArrow(), box: { x: -22, y: -28, width: 44, height: 34 }, scale: 0.8 },
  { key: 'header', svg: art.header(texts.site, texts.siteColor), box: { x: 0, y: 0, width: VIEW.width, height: VIEW.header + 3 }, scale: 1 },
  { key: 'pointer', svg: art.offerPointer(), box: { x: 0, y: -28, width: 42, height: 56 }, scale: 1 },
]

export const listTextures = (texts: TGameTexts): ITexture[] => [
  ...commonTextures(),
  ...crowdTextures(),
  ...allContenderTextures(texts),
  ...hrTextures(texts),
  ...bubbleTextures(texts),
  ...cardTextures(texts),
  ...skillTextures(),
  ...singleTextures(texts),
]

export const makeTextures = async (textures: Phaser.Textures.TextureManager, texts: TGameTexts, isOnPhone: boolean) => {
  const density = isOnPhone ? PIXEL_DENSITY.phone : PIXEL_DENSITY.computer
  await Promise.all(listTextures(texts).map(texture => drawTexture(textures, texture, density)))
}
