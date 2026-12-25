/** Draws the app icons and the chat previews out of the pictures of the game: npm run images, needs npm run dev */
import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import * as art from '../src/app/[lang]/(game)/engine/art.ts'
import { LANGUAGES, dictionaryOf } from '../src/i18n/languages.ts'

const TAGLINES = { ru: ['Один оффер на всех.', 'Держите 90 секунд'], en: ['One offer for everybody.', 'Hold it for 90 seconds'] }
const PREVIEW = { width: 1200, height: 630 }

const svg = (viewBox, content) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="100%" height="100%" id="picture" style="position:fixed;inset:0;z-index:9">${content}</svg>`
const at = (transform, content) => `<g transform="${transform}">${content}</g>`

const applicant = ({ look, lines, isYellow = false, damageStage = 0, legs = 'stand', stamp }) => [
  art.legs(legs), art.wavingArm(), art.sheet({ look, lines, isYellow, damageStage, stamp, direction: 1 }), art.laptopArm(),
].join('')

/** The face is in the middle: phones cut the corners off. */
const icon = ({ siteColor, stamp }) => svg('0 0 200 200', `<rect width="200" height="200" fill="${siteColor}"/>`
  + at('translate(140,358) rotate(-6) scale(1.35)', art.sheet({ look: art.LOOKS[0], lines: [], isYellow: true, damageStage: 0, stamp, direction: 1 })))

const preview = (language, { siteColor, site, playerSheet, sadSheets, stamp }, { title }) => {
  const words = title.split(/(?<=\S)\s(?=№|No)/)
  const gameFont = 'font-family="var(--font-dela)" stroke="#221c26" stroke-linejoin="round" paint-order="stroke"'
  return svg(`0 0 ${PREVIEW.width} ${PREVIEW.height}`, [
    '<rect width="1200" height="630" fill="#ffc928"/>',
    `<rect width="1200" height="84" fill="${siteColor}"/><path d="M0,84 H1200" stroke="#221c26" stroke-width="7"/>`,
    `<text x="50" y="58" font-family="Arial" font-weight="900" font-size="44" fill="#fff">${site}</text>`,
    ...words.map((line, i) => `<text x="50" y="${220 + i * 112}" ${gameFont} stroke-width="22" font-size="${language === 'ru' ? 104 : 88}" fill="#fff">${line}</text>`),
    ...TAGLINES[language].map((line, i) => `<text x="50" y="${432 + i * 54}" font-family="Arial" font-weight="700" font-size="42" fill="#221c26">${line}</text>`),
    '<path d="M600,612 H1230" stroke="#221c26" stroke-width="36"/>',
    at('translate(1085,600) scale(1.02)', applicant({ look: art.LOOKS[2], lines: sadSheets[0], damageStage: 2, stamp })),
    at('translate(905,600) scale(2.1)', art.hr(4, true, 'stand')),
    at('translate(1012,318) scale(1.35)', art.offer(dictionaryOf(language).game.offer)),
    at('translate(690,600) scale(1.02) rotate(4)', applicant({ look: art.LOOKS[0], lines: playerSheet, isYellow: true, legs: 'runA', stamp })),
  ].join(''))
}

await Promise.all(['public/icons', 'public/previews'].map(folder => mkdir(folder, { recursive: true })))
const browser = await chromium.launch()
const page = await browser.newPage()
for (const language of LANGUAGES) {
  const { game, page: texts } = dictionaryOf(language)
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
  for (const side of [180, 192, 512]) await draw(icon(game), { width: side, height: side }, `public/icons/${language}-${side}.png`)
  await draw(preview(language, game, texts), PREVIEW, `public/previews/${language}.png`)
}
await browser.close()
