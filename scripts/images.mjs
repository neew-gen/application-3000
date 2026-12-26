/** Draws the app icons and the chat previews out of the pictures of the game: npm run images, needs npm run dev */
import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { armKey, handKey, headKey, laptopKey, torsoKey } from '../src/app/[lang]/(game)/engine/characters/crowd.ts'
import { HR_FIGURE_SCALE, LEGWEAR, hrArmKey, hrCupKey, hrHandKey, hrHeadKey, hrTorsoKey } from '../src/app/[lang]/(game)/engine/characters/hr.ts'
import { ARM_FRAMES, STANDING_HEIGHT, refusingArm, strikingArm } from '../src/app/[lang]/(game)/engine/characters/motion.ts'
import { FIGURE_SCALE, JEANS, LAPTOP_X, bentLimb } from '../src/app/[lang]/(game)/engine/characters/parts.ts'
import { bubbleKey, listTextures } from '../src/app/[lang]/(game)/engine/textures.ts'
import { LANGUAGES, dictionaryOf } from '../src/i18n/languages.ts'

const TAGLINES = { ru: 'Один оффер на всех', en: 'One offer for everybody' }
/** «Можно без зарплаты!» */
const NO_SALARY = 6
const PREVIEW = { width: 1200, height: 630 }
const GROUND = 566
const HR_SCALE = 2.1
const PLAYER_SCALE = 1.7
const CROWD_SCALE = 1.12
const PLATFORM = 244

const svg = (viewBox, content) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="100%" height="100%" id="picture" style="position:fixed;inset:0;z-index:9">${content}</svg>`
const at = (transform, content) => `<g transform="${transform}">${content}</g>`
const atPoint = ({ x, y }, content) => at(`translate(${x},${y})`, content)

/** A wide step on almost straight legs: any single frame of the run in the game looks as if the knees give way. */
const STEP = [
  { side: 'near', from: { x: -8, y: -57 }, joint: { x: -20, y: -39 }, end: { x: -35, y: -24 }, angle: 34 },
  { side: 'far', from: { x: 10, y: -57 }, joint: { x: 25, y: -38 }, end: { x: 36, y: -16 }, angle: -12 },
]
const stepOf = legwear => STEP.map(({ side, angle, ...limb }) =>
  at(`translate(${limb.end.x},${limb.end.y + 2}) rotate(${angle})`, legwear[side].shoe) + bentLimb({ ...limb, color: legwear[side].color, width: 15 })).join('')

/** The same parts the figures of the game are put together from. */
const figuresOf = game => {
  const pictures = new Map(listTextures(game).map(texture => [texture.key, texture.svg]))
  const draw = key => {
    if (!pictures.has(key)) throw new Error(`No such picture: ${key}`)
    return pictures.get(key)
  }
  const body = (lean, parts) => at(`translate(0,${STANDING_HEIGHT}) rotate(${lean})`, parts.join(''))

  const applicant = ({ look, damageStage = 0, face = 'calm', lean = 0, armFrame = 1 }) => stepOf(JEANS) + body(lean, [
    draw(armKey(look, armFrame)),
    draw(torsoKey(look)),
    draw(headKey(look, damageStage, face)),
    atPoint({ x: LAPTOP_X, y: -52 }, draw(laptopKey(look, false))),
    atPoint(strikingArm(armFrame / (ARM_FRAMES - 1)).end, draw(handKey(look))),
  ])

  const palm = refusingArm(0).end
  const calmHr = () => stepOf(LEGWEAR) + body(4, [
    draw(hrArmKey(0)),
    draw(hrCupKey(0, 2)),
    draw(hrTorsoKey(-1)),
    draw(hrHeadKey(0, 'calm')),
    atPoint(palm, draw(hrHandKey(0))),
  ])

  return { draw, applicant, calmHr }
}

/** The face is in the middle: phones cut the corners off. */
const icon = ({ siteColor }, { draw }) => svg('0 0 200 200', `<rect width="200" height="200" fill="${siteColor}"/>`
  + at('translate(117,262) rotate(-6) scale(1.12)', draw(torsoKey('you')) + draw(headKey('you', 0, 'calm'))))

/** The menu of the game without its buttons: the player runs after the HR, the crowd takes the upper way. The logo is taken from the page itself. */
const preview = ({ siteColor, pitches }, { draw, applicant, calmHr }) => {
  const runner = (x, scale, content, y = GROUND) => at(`translate(${x},${y}) scale(${-scale},${scale})`, content)
  return svg(`0 0 ${PREVIEW.width} ${PREVIEW.height}`, [
    '<rect width="1200" height="630" fill="#7ccbf2"/>',
    `<rect y="${GROUND}" width="1200" height="80" fill="#3a3340"/><path d="M0,${GROUND} H1200" stroke="#221c26" stroke-width="7"/>`,
    `<rect x="936" y="${PLATFORM}" width="320" height="46" rx="14" fill="#fff" stroke="#221c26" stroke-width="6"/>`,
    `<path d="M939,${PLATFORM + 15} a12,12 0 0 1 12,-12 H1200 v12Z" fill="${siteColor}"/>`,
    runner(1142, CROWD_SCALE * FIGURE_SCALE, applicant({ look: '3', face: 'talk', lean: 4, armFrame: ARM_FRAMES - 1 }), PLATFORM - 3),
    runner(1010, CROWD_SCALE * FIGURE_SCALE, applicant({ look: '2', lean: 4 }), PLATFORM - 3),
    runner(1088, PLAYER_SCALE * FIGURE_SCALE, applicant({ look: 'you', face: 'talk', lean: 4, armFrame: ARM_FRAMES - 1 })),
    '<path d="M0,0 H768 L564,630 H0Z" fill="#221c26"/><path d="M0,0 H760 L556,630 H0Z" fill="#ffc928"/>',
    runner(790, HR_SCALE * HR_FIGURE_SCALE, calmHr()),
    at('translate(790,172) rotate(-6) scale(1.6)', draw('offer')),
    at('translate(1014,46) scale(1.2)', draw(bubbleKey(pitches[NO_SALARY], 1))),
  ].join(''))
}

await Promise.all(['public/icons', 'public/previews'].map(folder => mkdir(folder, { recursive: true })))
const browser = await chromium.launch()
const page = await browser.newPage()
for (const language of LANGUAGES) {
  const { game } = dictionaryOf(language)
  const figures = figuresOf(game)
  // The page brings the font of the game along.
  await page.goto(`http://localhost:5190/${language}/`)
  const draw = async ({ picture, size, path, tagline }) => {
    await page.setViewportSize(size)
    // On top of the page and outside of its body: there React would put its own things back.
    await page.evaluate(({ picture, tagline }) => {
      document.querySelectorAll('#picture, #words').forEach(old => old.remove())
      document.documentElement.insertAdjacentHTML('beforeend', picture)
      if (!tagline) return
      document.documentElement.insertAdjacentHTML('beforeend', `<div id="words" style="position:fixed;inset:0 auto 0 40px;z-index:10;display:grid;align-content:center;gap:44px;font:700 48px Arial;color:#221c26">${tagline}</div>`)
      document.querySelector('#words').prepend(document.querySelector('h1').cloneNode(true))
    }, { picture, tagline })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path })
  }
  for (const side of [180, 192, 512]) await draw({ picture: icon(game, figures), size: { width: side, height: side }, path: `public/icons/${language}-${side}.png` })
  await draw({ picture: preview(game, figures), size: PREVIEW, path: `public/previews/${language}.png`, tagline: TAGLINES[language] })
}
await browser.close()
