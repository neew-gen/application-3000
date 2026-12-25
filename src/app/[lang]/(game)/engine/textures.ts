import type Phaser from 'phaser'
import type { TGameTexts } from '@/i18n/ru'
import * as art from './art.ts'
import { COMBOS } from './combos.ts'
import { PLATFORMS, VIEW } from './config.ts'
import { HR_UPGRADES, UPGRADES, shoutOf } from './upgrades.ts'

const FIGURE_SCALE = 0.62
export const HR_SCALE = 1.05
const PIXEL_DENSITY = 2

interface IViewBox { x: number, y: number, width: number, height: number }
interface ITexture { key: string, svg: string, box: IViewBox, scale: number }

const FIGURE_BOX: IViewBox = { x: -145, y: -260, width: 290, height: 280 }
const SHEET_BOX: IViewBox = { x: -78, y: -248, width: 156, height: 214 }
const HR_BOX: IViewBox = { x: -95, y: -150, width: 190, height: 156 }

const DIRECTIONS = [1, -1] as const
const DAMAGE_STAGES = [0, 1, 2] as const
const REDNESS_LEVELS = [0, 1, 2, 3, 4]

const originByKey = new Map<string, [number, number]>()

export const sheetKey = (sheetId: string, damageStage: number, direction: number) => `sheet:${sheetId}:${damageStage}:${direction}`
export const hrKey = (redness: number, hasOffer: boolean, pose: art.THrPose) => `hr:${redness}:${hasOffer}:${pose}`
export const bubbleKey = (text: string, tailSide: number) => `bubble:${text}:${tailSide}`

export const place = (image: Phaser.GameObjects.Image, key: string) => {
  const [originX, originY] = originByKey.get(key)!
  return image.setTexture(key).setOrigin(originX, originY).setScale(1 / PIXEL_DENSITY)
}

const drawTexture = async (textures: Phaser.Textures.TextureManager, { key, svg, box, scale }: ITexture) => {
  const width = Math.ceil(box.width * scale * PIXEL_DENSITY)
  const height = Math.ceil(box.height * scale * PIXEL_DENSITY)
  const viewBox = `${box.x} ${box.y} ${box.width} ${box.height}`
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}">${svg}</svg>`

  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
  textures.addCanvas(key, canvas)
  originByKey.set(key, [-box.x / box.width, -box.y / box.height])
}

const sheetTextures = ({ sheets, sadSheets, playerSheet, stamp }: TGameTexts): ITexture[] => {
  const people = sheets.map((lines, index) => ({
    id: String(index),
    look: art.LOOKS[index % art.LOOKS.length],
    lines,
    sadLines: sadSheets[index % sadSheets.length],
    isYellow: false,
  }))
  people.push({ id: 'you', look: art.LOOKS[0], lines: playerSheet, sadLines: sadSheets[1], isYellow: true })

  return people.flatMap(({ id, look, lines, sadLines, isYellow }) =>
    DIRECTIONS.flatMap(direction => DAMAGE_STAGES.map(damageStage => ({
      key: sheetKey(id, damageStage, direction),
      svg: art.sheet({ look, damageStage, lines: damageStage === 2 ? sadLines : lines, direction, stamp, isYellow }),
      box: SHEET_BOX,
      scale: FIGURE_SCALE,
    }))))
}

const bodyTextures = (): ITexture[] => {
  const svgByKey = {
    laptop: art.laptopArm(),
    wave: art.wavingArm(),
    ball: art.crumpledSheet(),
    ...Object.fromEntries(art.LEGS_POSES.map(pose => [`legs:${pose}`, art.legs(pose)])),
  }
  return Object.entries(svgByKey).map(([key, svg]) => ({ key, svg, box: FIGURE_BOX, scale: FIGURE_SCALE }))
}

const hrTextures = (): ITexture[] => REDNESS_LEVELS.flatMap(redness =>
  [true, false].flatMap(hasOffer => art.HR_POSES.map(pose => ({
    key: hrKey(redness, hasOffer, pose),
    svg: art.hr(redness, hasOffer, pose),
    box: HR_BOX,
    scale: HR_SCALE,
  }))))

const redPhrases = (texts: TGameTexts) => [
  ...texts.refusals,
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

const singleTextures = (texts: TGameTexts): ITexture[] => [
  { key: 'offer', svg: art.offer(texts.offer), box: { x: -50, y: -52, width: 100, height: 92 }, scale: 0.95 },
  { key: 'benefits', svg: art.benefits(), box: { x: -40, y: -64, width: 80, height: 72 }, scale: 1.15 },
  { key: 'form', svg: art.testTaskForm(texts.taskTitle), box: { x: -66, y: -168, width: 132, height: 172 }, scale: 1 },
  { key: 'arrow', svg: art.playerArrow(), box: { x: -22, y: -28, width: 44, height: 34 }, scale: 0.8 },
  { key: 'header', svg: art.header(texts.site, texts.siteColor), box: { x: 0, y: 0, width: VIEW.width, height: VIEW.header + 3 }, scale: 1 },
  { key: 'pointer', svg: art.offerPointer(), box: { x: 0, y: -28, width: 42, height: 56 }, scale: 1 },
]

export const listTextures = (texts: TGameTexts): ITexture[] => [
  ...sheetTextures(texts),
  ...bodyTextures(),
  ...hrTextures(),
  ...bubbleTextures(texts),
  ...cardTextures(texts),
  ...singleTextures(texts),
]

export const makeTextures = async (textures: Phaser.Textures.TextureManager, texts: TGameTexts) => {
  await Promise.all(listTextures(texts).map(texture => drawTexture(textures, texture)))
}
