import Phaser from 'phaser'
import * as art from './art.ts'
import { PLATFORMS, VIEW } from './config.ts'
import * as texts from './texts.ts'
import { HR_UPGRADES, UPGRADES, shoutOf } from './upgrades.ts'

/** Local art units → world pixels. Textures are drawn twice as dense to stay sharp. */
export const FIGURE = 0.62
export const HR_SCALE = 1.05
const DENSITY = 2

interface Box { x: number, y: number, w: number, h: number }
export const FIGURE_BOX: Box = { x: -145, y: -260, w: 290, h: 280 }
const HR_BOX: Box = { x: -95, y: -150, w: 190, h: 156 }
const origins = new Map<string, [number, number]>()

const draw = async (textures: Phaser.Textures.TextureManager, key: string, body: string, box: Box, scale: number) => {
  const width = Math.ceil(box.w * scale * DENSITY), height = Math.ceil(box.h * scale * DENSITY)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" width="${width}" height="${height}">${body}</svg>`
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
  textures.addCanvas(key, canvas)
  origins.set(key, [-box.x / box.w, -box.y / box.h])
}

/** An image that stands on its own (0, 0) point, whatever box the texture was cut to. */
export const place = (image: Phaser.GameObjects.Image, key: string) => image.setTexture(key).setOrigin(...origins.get(key)!).setScale(1 / DENSITY)

export const sheetKey = (sheet: string, stage: number, dir: number) => `sheet:${sheet}:${stage}:${dir}`
export const hrKey = (mood: number, hold: boolean, pose: string) => `hr:${mood}:${hold}:${pose}`
export const bubbleKey = (text: string, tail: number) => `bubble:${text}:${tail}`

export const makeTextures = async (textures: Phaser.Textures.TextureManager) => {
  const jobs: Promise<void>[] = []
  const figure = (key: string, body: string) => jobs.push(draw(textures, key, body, FIGURE_BOX, FIGURE))
  const sheetBox: Box = { x: -78, y: -248, w: 156, h: 214 }
  const sides = [1, -1] as const, stages = [0, 1, 2] as const

  for (const dir of sides) for (const stage of stages) {
    const sheet = (id: string, look: number, lines: [string, string], yellow = false) =>
      jobs.push(draw(textures, sheetKey(id, stage, dir), art.sheet(art.LOOKS[look], stage, lines, dir, yellow), sheetBox, FIGURE))
    texts.SHEETS.forEach((lines, i) => sheet(String(i), i % art.LOOKS.length, stage === 2 ? texts.SAD_SHEETS[i % texts.SAD_SHEETS.length] : lines))
    sheet('you', 0, stage === 2 ? texts.SAD_SHEETS[1] : texts.PLAYER_SHEET, true)
  }
  for (const pose of Object.keys(art.LEGS) as (keyof typeof art.LEGS)[]) figure(`legs:${pose}`, art.legs(pose))
  figure('laptop', art.laptopArm())
  figure('wave', art.wavingArm())
  figure('ball', art.ball())
  for (const mood of [0, 1, 2, 3, 4]) for (const hold of [true, false]) for (const pose of ['stand', 'runA', 'runB'] as const) {
    jobs.push(draw(textures, hrKey(mood, hold, pose), art.hr(mood, hold, pose), HR_BOX, HR_SCALE))
  }
  const red = [...texts.REFUSALS, ...texts.RAGE, texts.ALREADY_RED, texts.HR_BACK, texts.IGNORE, texts.FILTERS, texts.TASK, ...HR_UPGRADES.map(shoutOf)], white = [...UPGRADES.map(shoutOf), texts.HELLO, ...texts.PITCHES, ...texts.SPAM, texts.HIRED, texts.BURNT, texts.SPAM_WARNING, texts.DIRECT_WARNING, texts.SICK_LEAVE, texts.RELOCATION, texts.DIRECT]
  for (const text of new Set([...red, ...white])) for (const tail of sides) {
    const w = art.bubbleWidth(text) + 60
    jobs.push(draw(textures, bubbleKey(text, tail), art.bubble(text, red.includes(text), tail), { x: -w / 2, y: -28, w, h: 76 }, 1))
  }
  jobs.push(draw(textures, 'offer', art.offer(), { x: -50, y: -52, w: 100, h: 92 }, 0.95))
  jobs.push(draw(textures, 'form', art.form(), { x: -66, y: -168, w: 132, h: 172 }, 1))
  jobs.push(draw(textures, 'arrow', art.arrow(), { x: -22, y: -28, w: 44, h: 34 }, 0.8))
  jobs.push(draw(textures, 'header', art.header(), { x: 0, y: 0, w: VIEW.width, h: VIEW.header + 3 }, 1))
  jobs.push(draw(textures, 'pointer', art.pointer(), { x: 0, y: -28, w: 42, h: 56 }, 1))
  PLATFORMS.forEach(({ w, h, title, note }, i) => jobs.push(draw(textures, `card:${i}`, art.card(w, h, title, note), { x: -4, y: -4, w: w + 14, h: h + 16 }, 1)))
  await Promise.all(jobs)
}
