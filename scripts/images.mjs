/** Draws the app icons and the chat previews out of the pictures of the game: npm run images, needs npm run dev */
import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { armKey, handKey, headKey, laptopKey, torsoKey } from '../src/app/[lang]/(game)/engine/characters/crowd.ts'
import { hrArmKey, hrCupKey, hrHandKey, hrHeadKey, hrTorsoKey } from '../src/app/[lang]/(game)/engine/characters/hr.ts'
import { ARM_FRAMES, STANDING_HEIGHT, refusingArm, strikingArm } from '../src/app/[lang]/(game)/engine/characters/motion.ts'
import { LAPTOP_X, legsKey } from '../src/app/[lang]/(game)/engine/characters/parts.ts'
import { listTextures } from '../src/app/[lang]/(game)/engine/textures.ts'
import { LANGUAGES, dictionaryOf } from '../src/i18n/languages.ts'

const TAGLINES = { ru: ['Один оффер на всех.', 'Держите 90 секунд'], en: ['One offer for everybody.', 'Hold it for 90 seconds'] }
const PREVIEW = { width: 1200, height: 630 }
const FURIOUS = 4

const svg = (viewBox, content) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="100%" height="100%" id="picture" style="position:fixed;inset:0;z-index:9">${content}</svg>`
const at = (transform, content) => `<g transform="${transform}">${content}</g>`
const atPoint = ({ x, y }, content) => at(`translate(${x},${y})`, content)

/** The same parts the figures of the game are put together from. */
const figuresOf = game => {
  const pictures = new Map(listTextures(game).map(texture => [texture.key, texture.svg]))
  const draw = key => {
    if (!pictures.has(key)) throw new Error(`No such picture: ${key}`)
    return pictures.get(key)
  }
  const body = (lean, parts) => at(`translate(0,${STANDING_HEIGHT}) rotate(${lean})`, parts.join(''))

  const applicant = ({ look, damageStage = 0, face = 'calm', legs = 'stand', lean = 0, armFrame = 1 }) => draw(legsKey('crowd', legs)) + body(lean, [
    draw(armKey(look, armFrame)),
    draw(torsoKey(look)),
    draw(headKey(look, damageStage, face)),
    atPoint({ x: LAPTOP_X, y: -52 }, draw(laptopKey(look, false))),
    atPoint(strikingArm(armFrame / (ARM_FRAMES - 1)).end, draw(handKey(look))),
  ])

  const palm = refusingArm(0).end
  const steam = [[-1, 84], [1, 84], [-1, 104], [1, 104]].map(([side, x], i) => at(`translate(${side * x},${i < 2 ? -164 : -180}) scale(${i < 2 ? 0.7 : 1})`, draw('puff')))
  const furiousHr = () => steam.join('') + draw(legsKey('hr', 'stand')) + body(0, [
    draw(hrArmKey(0)),
    draw(hrCupKey(FURIOUS, 2)),
    draw(hrTorsoKey(1)),
    draw(hrHeadKey(FURIOUS, 'calm')),
    atPoint({ x: palm.x + 22, y: palm.y - 30 }, draw('hr-refusal')),
    atPoint(palm, draw(hrHandKey(FURIOUS))),
  ])

  return { draw, applicant, furiousHr }
}

/** The face is in the middle: phones cut the corners off. */
const icon = ({ siteColor }, { draw }) => svg('0 0 200 200', `<rect width="200" height="200" fill="${siteColor}"/>`
  + at('translate(117,262) rotate(-6) scale(1.12)', draw(torsoKey('you')) + draw(headKey('you', 0, 'calm'))))

const preview = (language, { siteColor, site }, { title }, { draw, applicant, furiousHr }) => {
  const words = title.split(/(?<=\S)\s(?=№|No)/)
  const gameFont = 'font-family="var(--font-dela)" stroke="#221c26" stroke-linejoin="round" paint-order="stroke"'
  return svg(`0 0 ${PREVIEW.width} ${PREVIEW.height}`, [
    '<rect width="1200" height="630" fill="#ffc928"/>',
    `<rect width="1200" height="84" fill="${siteColor}"/><path d="M0,84 H1200" stroke="#221c26" stroke-width="7"/>`,
    `<text x="50" y="58" font-family="Arial" font-weight="900" font-size="44" fill="#fff">${site}</text>`,
    ...words.map((line, i) => `<text x="50" y="${220 + i * 112}" ${gameFont} stroke-width="22" font-size="${language === 'ru' ? 104 : 88}" fill="#fff">${line}</text>`),
    ...TAGLINES[language].map((line, i) => `<text x="50" y="${432 + i * 54}" font-family="Arial" font-weight="700" font-size="42" fill="#221c26">${line}</text>`),
    '<path d="M560,612 H1230" stroke="#221c26" stroke-width="36"/>',
    at('translate(1130,594) scale(-0.9,0.9)', applicant({ look: '3', damageStage: 2, lean: 6 })),
    at('translate(908,594) scale(1.35)', furiousHr()),
    at('translate(908,215) scale(1.6)', draw('offer')),
    at('translate(640,594) scale(0.98)', applicant({ look: 'you', face: 'talk', legs: 1, lean: 4, armFrame: ARM_FRAMES - 1 })),
  ].join(''))
}

await Promise.all(['public/icons', 'public/previews'].map(folder => mkdir(folder, { recursive: true })))
const browser = await chromium.launch()
const page = await browser.newPage()
for (const language of LANGUAGES) {
  const { game, page: texts } = dictionaryOf(language)
  const figures = figuresOf(game)
  // The page brings the font of the game along.
  await page.goto(`http://localhost:5190/${language}/`)
  const draw = async (picture, size, path) => {
    await page.setViewportSize(size)
    // On top of the page and outside of its body: there React would put its own things back.
    await page.evaluate(content => {
      document.querySelector('#picture')?.remove()
      document.documentElement.insertAdjacentHTML('beforeend', content)
    }, picture)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path })
  }
  for (const side of [180, 192, 512]) await draw(icon(game, figures), { width: side, height: side }, `public/icons/${language}-${side}.png`)
  await draw(preview(language, game, texts, figures), PREVIEW, `public/previews/${language}.png`)
}
await browser.close()
