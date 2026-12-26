import { expect, test, type Page } from '@playwright/test'
import type Phaser from 'phaser'
import type { Arena } from '../src/app/[lang]/(game)/engine/Arena.ts'
import { VACANCY_TEXT } from '../src/app/[lang]/(game)/engine/art.ts'
import type { ICombo } from '../src/app/[lang]/(game)/engine/combos.ts'
import { PLATFORMS } from '../src/app/[lang]/(game)/engine/config.ts'
import type { IRoundLog } from '../src/app/[lang]/(game)/engine/recorder.ts'
import { en } from '../src/i18n/en.ts'
import { ru } from '../src/i18n/ru.ts'
import { beginWithHr } from './beginWithHr.ts'
import { playWithoutDatabase } from './withoutDatabase.ts'

declare global {
  interface Window { game: Phaser.Game, autoplay: (rounds: number) => { winner: string }[], arena: Arena, play: (frames: number, fps?: number, draw?: boolean) => void }
}

const startRound = async (page: Page) => {
  await playWithoutDatabase(page)
  await page.addInitScript(() => {
    const createOscillator = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      document.documentElement.dataset.sound = 'on'
      return createOscillator.call(this)
    }
  })
  await page.goto('/ru/')
  await beginWithHr(page)
  await page.getByRole('button', { name: 'Откликнуться' }).click()
  await page.waitForFunction(() => window.game?.scene.isActive('arena'))
  await page.evaluate(() => {
    window.game.loop.sleep()
    let clock = performance.now() + 1e6
    window.play = (frames, fps = 60, draw = false) => { for (let i = 0; i < frames; i++) window.game[draw ? 'step' : 'headlessStep'](clock += 1000 / fps, 1000 / fps) }
    window.arena = window.game.scene.getScene('arena') as Arena
  })
}

const levelWindow = (page: Page) => page.getByRole('dialog', { name: /^Уровень/ })
const endWindow = (page: Page) => page.getByRole('dialog', { name: /^Оффер/ })

test.beforeEach(({ page }) => startRound(page))

test('a whole round ends with a verdict and starts again', async ({ page }) => {
  await page.evaluate(() => window.autoplay(1))
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText(/Оффер/)
  await expect(page.getByRole('dialog').getByRole('definition').first()).toContainText(/\d+\.\d с/)
  await page.getByRole('button', { name: 'Откликнуться ещё раз' }).click()
  await expect(endWindow(page)).toBeHidden()
  await page.waitForFunction(() => { const { elapsedSeconds, isOver } = window.game.scene.getScene('arena') as Arena; return !isOver && elapsedSeconds < 5 })
})

test('whoever held the offer the longest wins, even when somebody else has it at the end', async ({ page }) => {
  await page.evaluate(() => {
    const { arena, play } = window
    arena.offer.secondsHeld.set(arena.player.name, 20).set(arena.hr.name, 15)
    arena.elapsedSeconds = 89.9
    play(12)
  })
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Оффер ваш!')
  await expect(page.getByRole('dialog').getByRole('definition').first()).toContainText('20.0 с')
})

test('relocation shakes everybody off: nobody jumps after the player and the crowd does not go mad', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player } = arena
    arena.levels.gainExperience = () => {}
    while (arena.elapsedSeconds < 25 || player.isBurnt) play(1)
    arena.offer.giveTo(player)
    const bot = arena.bots.list.find(({ isBurnt }) => !isBurnt)!
    arena.skills.scheduleSilentJump({ from: bot, to: player, at: arena.elapsedSeconds + 0.5 })
    for (const mad of arena.bots.list) mad.furiousUntil = arena.elapsedSeconds + 5
    arena.skills.use('E')
    let closest = Infinity, mad = 0
    for (let i = 0; i < 180; i++) {
      play(1)
      if (i < 60) closest = Math.min(closest, Math.hypot(bot.x - player.x, bot.y - player.y))
      mad = Math.max(mad, arena.bots.list.filter(one => one.isFurious).length)
    }
    return { closest, mad }
  })
  expect(result.closest).toBeGreaterThan(300)
  expect(result.mad).toBe(0)
})

test('the HR does not hide behind the shield right after a jump behind', async ({ page }) => {
  const shieldedAt = await page.evaluate(() => {
    const { arena, play } = window, { hr, skills } = arena
    arena.shots.update = () => {}
    arena.bots.addNewcomer = () => {}
    arena.offer.giveTo(arena.hr)
    hr.health = hr.maxHealth
    skills.use('E')
    play(30)
    hr.health = Math.ceil(hr.maxHealth * 0.6)
    const jumpedAt = arena.elapsedSeconds
    while (hr.shieldUntil < arena.elapsedSeconds && arena.elapsedSeconds < jumpedAt + 6) play(1)
    return arena.elapsedSeconds - jumpedAt
  })
  expect(shieldedAt).toBeGreaterThan(2.5)
  expect(shieldedAt).toBeLessThan(5)
})

test('two contenders join, hunt whoever has the offer and come back after a burnout', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, shots } = arena
    const present = () => bots.list.filter(bot => bot.isContender && !bot.isBurnt)
    arena.levels.gainExperience = () => {}
    shots.update = () => {}
    while (arena.elapsedSeconds < 16) play(1)
    const names = present().map(({ name }) => name).sort()
    arena.offer.giveTo(player)
    play(60 * 3)
    const targets = present().map(({ target }) => target?.name)
    shots.burnOut(present()[0], arena.hr)
    const left = present().length
    play(60 * 6)
    return { names, targets, left, back: present().length }
  })
  expect(result).toEqual({ names: ['Карьерист', 'Племянник'], targets: ['Вы', 'Вы'], left: 1, back: 2 })
})

test('late contenders come with the seconds of the leader, once', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, offer, shots } = arena
    arena.roundSeconds = 180
    arena.levels.gainExperience = () => {}
    shots.update = () => {}
    offer.update = () => {}
    offer.secondsHeld.set(player.name, 50)
    const secondsOf = (name: string) => offer.secondsHeld.get(name)
    const comeAt = (second: number) => { arena.elapsedSeconds = second; play(3); return [secondsOf('Вайб-кодер'), secondsOf('Сын маминой подруги')] }
    const seen = [comeAt(89), comeAt(91.1)]
    const news = arena.randomEvents.news
    offer.secondsHeld.set(player.name, 100)
    seen.push(comeAt(151))
    shots.burnOut(bots.list.find(({ name }) => name === 'Вайб-кодер')!, arena.hr)
    seen.push(comeAt(160))
    return { seen, news }
  })
  expect(result.seen).toEqual([[undefined, undefined], [53.5, undefined], [53.5, 122], [53.5, 122]])
  expect(result.news).toBe('Вайб-кодер опоздал, но ему засчитали 54 с')
})

test('a rival burnt out with the offer in hands takes a level of envy away', async ({ page }) => {
  const levels = await page.evaluate(() => {
    const { arena, play } = window, { player, offer, shots, bots } = arena
    arena.levels.gainExperience = () => {}
    shots.update = () => {}
    while (bots.list.filter(bot => !bot.isBurnt).length < 2) play(1)
    const burnSomebody = () => shots.burnOut(bots.list.find(bot => !bot.isBurnt)!, player)
    offer.giveTo(player)
    player.envySeconds = 60
    play(1)
    const before = offer.envyLevelOf(player)
    burnSomebody()
    const afterOne = offer.envyLevelOf(player)
    burnSomebody()
    return [before, afterOne, offer.envyLevelOf(player)]
  })
  expect(levels).toEqual([3, 2, 1])
})

test('benefits give an upgrade to whoever comes first', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, randomEvents } = arena
    arena.shots.update = () => {}
    arena.bots.addNewcomer = () => {}
    randomEvents.dropBenefits()
    const [{ x, y }, ...others] = randomEvents.benefits
    const distanceToOffer = Math.min(...randomEvents.benefits.map(({ x, y }) => Math.hypot(x - arena.offer.x, y - arena.offer.y)))
    const distanceToOthers = Math.min(...others.map(other => Math.hypot(x - other.x, y - other.y)))
    player.hitbox.body.reset(x, y)
    play(2)
    return { distanceToOffer, distanceToOthers, left: randomEvents.benefits.length, level: player.level, cards: arena.levels.choices.length }
  })
  expect(result.distanceToOffer).toBeGreaterThan(600)
  expect(result.distanceToOthers).toBeGreaterThan(1100)
  expect(result).toMatchObject({ left: 2, level: 1, cards: 3 })
  await expect(page.getByRole('dialog', { name: /^Соцпакет/ }).getByRole('button')).toHaveCount(3)
})

test('a round may begin with an unattended offer or with the offer at a contender', async ({ page }) => {
  const begin = (opening: 'ground' | 'contender') => page.evaluate(opening => {
    const { game, arena, play } = window
    arena.opening = opening
    game.scene.stop('arena')
    game.scene.start('arena')
    play(4)
    const texts = arena.children.list.map(one => one as unknown as { text?: string, y: number, scrollFactorX: number })
    const score = texts.filter(({ text, y, scrollFactorX }) => text && y === 53 && scrollFactorX === 0).map(({ text }) => text)
    return { holder: arena.offer.holder?.name, hr: arena.hr.hasOffer, score }
  }, opening)
  expect(await begin('ground')).toEqual({ holder: undefined, hr: false, score: ['HR', '0.0 с'] })
  expect(await begin('contender')).toEqual({ holder: 'Племянник', hr: false, score: ['Племянник', expect.stringMatching(/^\d+\.\d с$/)] })
})

const FLAGS = { spambot: 'endlessSpam', eternal: 'angryShield', pull: 'stealingJump', nomad: 'leavesDecoy', chain: 'chainsBursts', ram: 'rams', leech: 'healsByHits', career: 'growsByBurns' }
const takeCombo = (page: Page, id: ICombo['id']) => page.evaluate(({ id, flag }) => {
  const { levels, player } = window.arena
  levels.giveUpgrade(player)
  const [card] = levels.choices
  levels.choices = [{ ...card, id, apply: stats => { Object.assign(stats, { [flag]: true }) } }]
  levels.choose(id)
}, { id, flag: FLAGS[id] })

test('spambot writes by itself', async ({ page }) => {
  const spam = () => page.evaluate(() => {
    const { arena, play } = window, { shots, player, hr } = arena
    const { throwWord } = shots
    let words = 0
    arena.levels.gainExperience = () => {}
    arena.bots.addNewcomer = () => {}
    shots.throwWord = (word, text) => { if (word.from === player && arena.texts.spam.includes(text)) words++; throwWord.call(shots, word, text) }
    for (let i = 0; i < 60; i++) { hr.hitbox.body.reset(player.x + 300, player.y); hr.health = hr.maxHealth; player.health = player.maxHealth; play(1) }
    shots.throwWord = throwWord
    return words
  })
  expect(await spam()).toBe(0)
  await takeCombo(page, 'spambot')
  expect(await spam()).toBeGreaterThan(3)
})

test('eternal sick leave sends words back to the sender, three times stronger', async ({ page }) => {
  await takeCombo(page, 'eternal')
  const lost = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, shots } = arena
    arena.levels.gainExperience = () => {}
    arena.hrBehaviour.update = () => {}
    arena.playerControl.update = () => {}
    const bot = bots.addContender(0)
    bots.update = () => {}
    player.shieldUntil = Infinity
    bot.hitbox.body.reset(player.x + 400, player.y)
    shots.throwWord({ from: bot, to: player, speed: 500, target: player }, arena.texts.pitches[0])
    for (let i = 0; i < 90; i++) { bot.hitbox.body.reset(player.x + 400, player.y - i); play(1) }
    return bot.maxHealth - bot.health
  })
  // A contender hits for two.
  expect(lost).toBe(6)
})

test('friends in high places: the jump takes the offer at once', async ({ page }) => {
  await takeCombo(page, 'pull')
  const isMine = await page.evaluate(() => {
    const { arena, play } = window
    arena.levels.gainExperience = () => {}
    arena.offer.giveTo(arena.hr)
    arena.skills.use('E')
    play(60)
    return arena.offer.isHeldBy(arena.player)
  })
  expect(isMine).toBe(true)
})

for (const isIll of [true, false]) {
  test(`the double of a player ${isIll ? 'on sick leave sends words back to the sender' : 'without sick leave only takes words'}`, async ({ page }) => {
    await takeCombo(page, 'nomad')
    await freezeRivals(page)
    const result = await page.evaluate(isIll => {
      const { arena, play } = window, { player, bots, offer, decoy, shots, skills } = arena
      const bot = bots.addContender(0)
      offer.giveTo(player)
      play(30)
      if (isIll) skills.use('Q')
      skills.use('E')
      const double = decoy.actor!
      const hold = () => { bot.hitbox.body.reset(double.x + 300, double.y); play(1) }
      hold()
      player.shieldUntil = 0
      shots.throwWord({ from: bot, to: double, speed: 560, target: double }, arena.texts.pitches[0])
      const before = arena.rivalsBurnt
      bot.health = 1
      for (let i = 0; i < 90; i++) hold()
      return { burnt: arena.rivalsBurnt - before, words: shots.list.length, isDoubleThere: decoy.actor === double }
    }, isIll)
    expect(result).toEqual({ burnt: isIll ? 1 : 0, words: 0, isDoubleThere: true })
  })
}

test('digital nomad leaves a double, everybody runs after it for a while', async ({ page }) => {
  await takeCombo(page, 'nomad')
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, offer, decoy } = arena
    arena.levels.gainExperience = () => {}
    arena.shots.update = () => {}
    const bot = bots.addContender(0)
    offer.giveTo(player)
    play(120)
    arena.skills.use('E')
    play(100)
    const during = [bot.target === decoy.actor, bot.target === player]
    play(60 * 4)
    return { during, isGone: !decoy.actor, after: bot.target === player }
  })
  expect(result).toEqual({ during: [true, false], isGone: true, after: true })
})

const freezeRivals = (page: Page) => page.evaluate(() => {
  const { arena } = window
  arena.levels.gainExperience = () => {}
  arena.bots.addNewcomer = () => {}
  arena.bots.update = () => {}
  arena.hrBehaviour.update = () => {}
  arena.playerControl.update = () => {}
  // Words already in the air would hit somebody in the middle of a test.
  arena.shots.list = []
})

test('the counter shows every application thrown, the words of the HR do not count', async ({ page }) => {
  await freezeRivals(page)
  const counted = await page.evaluate(() => {
    const { arena, play } = window, { player, hr, bots, shots, texts } = arena
    const before = arena.applicationsThrown
    for (const from of [player, bots.addContender(0), hr]) shots.throwWord({ from, to: { x: 0, y: 0 }, speed: 10 }, texts.pitches[0])
    play(1)
    const shown = arena.children.list.map(one => (one as { text?: string }).text)
    return { thrown: arena.applicationsThrown - before, isShown: shown.includes(`Откликов: ${arena.applicationsThrown}`) }
  })
  expect(counted).toEqual({ thrown: 2, isShown: true })
})

test('a word flies through a rival, a burnt rival bursts into words', async ({ page }) => {
  await freezeRivals(page)
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, shots, texts } = arena
    const [near, far] = [bots.addContender(0), bots.addContender(1)]
    const hold = () => { near.hitbox.body.reset(player.x + 250, player.y); far.hitbox.body.reset(player.x + 450, player.y) }
    player.stats.pierces = 1
    hold()
    shots.throwWord({ from: player, to: near, speed: 560 }, texts.pitches[0])
    for (let i = 0; i < 70; i++) { hold(); play(1) }
    const lost = [near.maxHealth - near.health, far.maxHealth - far.health]
    shots.list = []
    player.stats.burstWords = 5
    shots.burnOut(near, player)
    play(1)
    return { lost, words: shots.list.length }
  })
  expect(result).toEqual({ lost: [1, 1], words: 5 })
})

test('icebreaker: running into a rival hurts', async ({ page }) => {
  await takeCombo(page, 'ram')
  await freezeRivals(page)
  const lost = await page.evaluate(() => {
    const { arena, play } = window, { player, bots } = arena
    const bot = bots.addContender(0)
    const touch = (speed: number) => { bot.hitbox.body.reset(player.x + 40, player.y); player.hitbox.body.setVelocityX(speed); play(1); return bot.maxHealth - bot.health }
    return { standing: touch(0), running: touch(390) }
  })
  expect(lost).toEqual({ standing: 0, running: 2 })
})

test('energy vampire and climbing over heads make healthier', async ({ page }) => {
  await takeCombo(page, 'leech')
  await takeCombo(page, 'career')
  await freezeRivals(page)
  const health = await page.evaluate(() => {
    const { player, bots, shots } = window.arena
    const bot = bots.addContender(0), most = player.maxHealth
    player.health = 1
    shots.hit({ from: player, velocityX: 1, damage: 1 }, bot)
    const afterHit = player.health
    shots.burnOut(bot, player)
    return { afterHit, grown: player.maxHealth - most }
  })
  expect(health).toEqual({ afterHit: 2, grown: 1 })
})

test('mass mailing: words from the burnt find the next one', async ({ page }) => {
  await takeCombo(page, 'chain')
  await freezeRivals(page)
  const lost = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, shots } = arena
    const [burnt, next] = [bots.addContender(0), bots.addContender(1)]
    arena.offer.giveTo(player)
    burnt.hitbox.body.reset(player.x + 200, player.y)
    player.stats.burstWords = 5
    shots.burnOut(burnt, player)
    for (let i = 0; i < 60; i++) { next.hitbox.body.reset(player.x + 500, player.y - 200 - i); play(1) }
    return next.maxHealth - next.health
  })
  expect(lost).toBe(5)
})

test('a rival burnt out by words of a burst does not burst', async ({ page }) => {
  await freezeRivals(page)
  const words = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, shots } = arena
    const bot = bots.addContender(0)
    player.stats.burstWords = 5
    bot.health = 1
    shots.hit({ from: player, velocityX: 1, damage: 1, isFromBurst: true }, bot)
    play(1)
    return { isBurnt: bot.isBurnt, words: shots.list.filter(({ from }) => from === player).length }
  })
  expect(words).toEqual({ isBurnt: true, words: 0 })
})

test('a rival burnt out without the offer teaches more than with it', async ({ page }) => {
  const learnt = await page.evaluate(() => {
    const { arena, play } = window, { player, bots, hr, offer, shots } = arena
    bots.addNewcomer = () => {}
    const burnRival = () => {
      while (bots.list.filter(bot => !bot.isBurnt && !bot.isContender).length < 1) Object.getPrototypeOf(bots).addNewcomer.call(bots)
      const before = player.experience
      shots.burnOut(bots.list.find(bot => !bot.isBurnt && !bot.isContender)!, player)
      return player.experience - before
    }
    play(300)
    arena.levels.gainExperience = (actor, amount = 1) => { actor.experience += amount }
    offer.giveTo(hr)
    const hunter = burnRival()
    offer.giveTo(player)
    return { hunter, holder: burnRival() }
  })
  expect(learnt).toEqual({ hunter: 2.5, holder: 0.5 })
})

test('a contender comes stronger when a rival is far ahead, even more so in a hard game', async ({ page }) => {
  const levels = await page.evaluate(() => {
    const { arena } = window, { bots, offer, player } = arena
    const levelOfNewContender = (difficulty: number) => {
      arena.difficulty = difficulty
      return bots.addContender(0).level
    }
    const atStart = levelOfNewContender(1)
    offer.secondsHeld.set(player.name, 21)
    return { atStart, easy: levelOfNewContender(0), hard: levelOfNewContender(1) }
  })
  expect(levels).toEqual({ atStart: 1, easy: 5, hard: 11 })
})

test('a card tells what it combines with only after the combo is found', async ({ page }) => {
  const showCards = () => page.evaluate(() => {
    const { arena } = window, { levels, player } = arena
    levels.choices = []
    player.takenUpgrades.clear()
    player.takenUpgrades.set('damage', 1)
    do { levels.choices = []; levels.giveUpgrade(player) } while (!levels.choices.some(({ id }) => id === 'direct'))
  })
  const card = page.getByRole('button', { name: /Мама знает директора/ })
  await showCards()
  await expect(card).toBeVisible()
  await expect(card).toContainText('+?=?')
  await expect(card).not.toContainText('Блат')
  await page.evaluate(() => { window.arena.levels.choose('direct') })
  await takeCombo(page, 'pull')
  await showCards()
  await expect(card).toContainText('Соберёт связку «Блат»')
})

test('a card taken once says so, and the window lists what the player has', async ({ page }) => {
  await page.evaluate(() => {
    const { levels, player } = window.arena
    player.takenUpgrades.clear()
    player.takenUpgrades.set('spam', 1)
    do { levels.choices = []; levels.giveUpgrade(player) } while (!levels.choices.some(({ id }) => id === 'spam'))
  })
  await expect(page.getByRole('button', { name: /Уже есть/ })).toHaveCount(1)
  await expect(page.getByRole('button', { name: /Уже есть/ })).toContainText('Нейронка по подписке')
})

test('a combo begun in this round is shown in the pause without its other half', async ({ page }) => {
  await page.evaluate(() => { window.arena.player.takenUpgrades.set('fire', 1); window.arena.pause() })
  await page.getByRole('button', { name: 'Связки' }).click()
  await expect(page.getByRole('dialog', { name: 'Связки' }).getByRole('listitem')).toHaveText(['?✓ Курсы слепой печати + ?'])
})

test('a collected combo opens in the pause and stays open in the menu', async ({ page }) => {
  const cards = page.getByRole('dialog', { name: 'Связки' }).getByRole('listitem')
  await page.evaluate(() => { window.arena.pause() })
  await page.getByRole('button', { name: 'Связки' }).click()
  await expect(cards).toHaveCount(0)
  await page.getByRole('button', { name: 'Понятно' }).click()
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await takeCombo(page, 'pull')
  await page.evaluate(() => { window.arena.pause() })
  await page.getByRole('button', { name: 'Связки' }).click()
  await expect(cards).toHaveText([/^✓ Блат/])
  await page.getByRole('button', { name: 'Понятно' }).click()
  await page.getByRole('button', { name: 'В меню' }).click()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  await page.getByRole('button', { name: 'Связки' }).click()
  await expect(cards).toHaveCount(8)
  await expect(cards.filter({ hasText: '+ ?' })).toHaveCount(7)
  await expect(cards.filter({ hasText: 'Блат' })).toHaveCount(1)
})

test('a laid off card drops everybody who stands on it and comes back', async ({ page }) => {
  const feet = await page.evaluate(() => {
    const { arena, play } = window, { player, randomEvents } = arena
    arena.shots.update = () => {}
    arena.bots.addNewcomer = () => {}
    arena.offer.giveTo(arena.hr)
    const card = arena.cards.find(({ y }) => y === 1070)!
    const standOnCard = () => { player.hitbox.body.reset(card.x + card.width / 2, card.y - 90); play(30); return player.feet - card.y }
    const before = standOnCard()
    randomEvents.layOffCard(card)
    play(60)
    const warned = player.feet - card.y
    play(90)
    const vanished = player.feet - card.y
    play(60 * 4)
    return { before, warned, vanished, after: standOnCard(), isVisible: card.image.visible }
  })
  expect(Math.abs(feet.before)).toBeLessThan(3)
  expect(Math.abs(feet.warned)).toBeLessThan(3)
  expect(feet.vanished).toBeGreaterThan(50)
  expect(Math.abs(feet.after)).toBeLessThan(3)
  expect(feet.isVisible).toBe(true)
})

test('both events happen during a round, none in its last seconds', async ({ page }) => {
  const seconds = await page.evaluate(() => {
    const { arena, play } = window, { randomEvents } = arena
    const seen: Record<string, number[]> = { benefits: [], layoff: [] }
    const { layOffCard } = randomEvents
    arena.levels.gainExperience = () => {}
    randomEvents.dropBenefits = () => { seen.benefits.push(arena.elapsedSeconds) }
    randomEvents.layOffCard = () => { seen.layoff.push(arena.elapsedSeconds); layOffCard.call(randomEvents) }
    while (!arena.isOver) play(1)
    return seen
  })
  expect(seconds.benefits.length).toBeGreaterThan(0)
  expect(seconds.layoff.length).toBeGreaterThan(0)
  expect(Math.max(...seconds.benefits, ...seconds.layoff)).toBeLessThan(85)
})

for (const keys of [['KeyS'], ['KeyS', 'Space'], ['Space', 'KeyS']]) {
  test(`${keys.join(' + ')} drops through a card`, async ({ page }) => {
    const feet = () => page.evaluate(() => window.arena.player.feet)
    await page.evaluate(() => {
      window.arena.bots.addNewcomer = () => {}
      window.arena.hrBehaviour.update = () => {}
      window.arena.player.hitbox.body.reset(1390, 1530 - 73)
      window.play(30)
    })
    expect(await feet()).toBeCloseTo(1530, 0)
    for (const key of keys) {
      await page.keyboard.down(key)
      await page.evaluate(() => window.play(2))
    }
    await page.evaluate(() => { window.arena.playerControl['jump'](); window.play(60) })
    for (const key of keys) await page.keyboard.up(key)
    expect(await feet()).toBeCloseTo(1750, 0)
  })
}

for (const fps of [60, 120, 144]) {
  test(`the runner does not tremble against the camera at ${fps} Hz`, async ({ page }) => {
    const worst = await page.evaluate(fps => {
      const { arena, play } = window, camera = arena.cameras.main, seen: number[] = []
      arena.bots.addNewcomer = () => {}
      arena.hrBehaviour.update = () => {}
      arena.player.untouchableUntil = Infinity
      arena.player.hitbox.body.reset(1000, 1670)
      arena.playerControl.keys.RIGHT.isDown = true
      play(fps, fps, true)
      for (let i = 0; i < fps / 2; i++) {
        play(1, fps, true)
        seen.push(arena.player['figure'].parts.body.x - camera.scrollX)
      }
      return Math.max(...seen.slice(1).map((x, i) => Math.abs(x - seen[i])))
    }, fps)
    expect(worst).toBeLessThan(1)
  })
}

test('tests are silent', async ({ page }) => {
  await page.evaluate(() => window.play(60))
  await expect(page.locator('html')).not.toHaveAttribute('data-sound')
})

test('a new level stops the time, the text is not selected, a key takes a card', async ({ page }) => {
  await page.evaluate(() => { while (!window.arena.levels.choices.length) window.arena.levels.gainExperience(window.arena.player) })
  await expect(levelWindow(page).getByRole('button')).toHaveCount(3)
  await levelWindow(page).getByRole('heading').click({ clickCount: 3 })
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('')
  const before = await page.evaluate(() => { const was = window.arena.elapsedSeconds; window.play(30); return [was, window.arena.elapsedSeconds] })
  expect(before[1]).toBe(before[0])
  await page.waitForTimeout(500)
  await page.keyboard.press('2')
  await expect(levelWindow(page)).toBeHidden()
  expect(await page.evaluate(() => { window.play(30); return [window.arena.elapsedSeconds > 0, window.arena.player.takenUpgrades.size] })).toEqual([true, 1])
  expect(await page.evaluate(() => window.arena.elapsedSeconds)).toBeGreaterThan(before[1])
})

test('the windows work from the keyboard', async ({ page }) => {
  await page.evaluate(() => { while (!window.arena.levels.choices.length) window.arena.levels.gainExperience(window.arena.player) })
  await page.waitForTimeout(500)
  await levelWindow(page).getByRole('button').first().focus()
  await page.keyboard.press('Enter')
  await expect(levelWindow(page)).toBeHidden()
  await page.evaluate(() => { window.arena.elapsedSeconds = 89.9; window.play(12) })
  await page.getByRole('button', { name: 'Откликнуться ещё раз' }).focus()
  await page.keyboard.press('Enter')
  await expect(endWindow(page)).toBeHidden()
})

test('the crowd goes mad at the player with the offer, even in a far corner, and calms down without it', async ({ page }) => {
  const mad = await page.evaluate(() => {
    const { arena, play } = window
    arena.player.untouchableUntil = Infinity
    arena.levels.gainExperience = () => {}
    while (arena.elapsedSeconds < 25) play(1)
    // Nobody burns out meanwhile, so the mad ones can be counted.
    arena.shots.update = () => {}
    while (arena.bots.list.filter(bot => !bot.isBurnt).length < 5) play(1)
    arena.offer.giveTo(arena.hr)
    play(2)
    arena.offer.giveTo(arena.player)
    arena.player.untouchableUntil = Infinity
    arena.player.hitbox.body.reset(4400, 1450)
    const furious = () => arena.bots.list.filter(bot => bot.isFurious && !bot.isBurnt).length
    play(90)
    const before = furious()
    play(60)
    const after = furious()
    arena.offer.giveTo(arena.hr)
    play(2)
    return [before, after, furious()]
  })
  expect(mad[0]).toBe(0)
  expect(mad[1]).toBe(3)
  expect(mad[2]).toBe(0)
})

test('a jump forgives: two quick presses reach the next card, the edge and an early press count', async ({ page }) => {
  const seen = await page.evaluate(() => {
    const { arena, play } = window, { player, playerControl, hr } = arena, { body } = player.hitbox
    arena.bots.addNewcomer = () => {}
    arena.hrBehaviour.update = () => {}
    hr.hitbox.body.reset(4500, 1677)
    const stand = (x: number, feet: number) => { body.reset(x, feet - 73); play(30) }
    const jumpTwice = (gap: number) => { playerControl.jump(); play(gap); playerControl.jump() }

    stand(1300, 1750)
    jumpTwice(4)
    play(90)
    const feetAfterQuickPresses = player.feet

    playerControl.keys.RIGHT.isDown = true
    for (let i = 0; i < 200 && player.isGrounded; i++) play(1)
    play(3)
    playerControl.jump()
    playerControl.keys.RIGHT.isDown = false
    const speedAfterEdge = body.velocity.y

    stand(1300, 1530)
    jumpTwice(12)
    for (let i = 0; i < 200 && (body.velocity.y < 0 || player.feet < 1500); i++) play(1)
    playerControl.jump()
    const speedBeforeLanding = body.velocity.y
    play(5)
    return { feetAfterQuickPresses, speedAfterEdge, speedBeforeLanding, speedAfterLanding: body.velocity.y }
  })
  expect(seen.feetAfterQuickPresses).toBeCloseTo(1530, 0)
  expect(seen.speedAfterEdge).toBeLessThan(-800)
  expect(seen.speedBeforeLanding).toBeGreaterThan(0)
  expect(seen.speedAfterLanding).toBeLessThan(-500)
})

test('the offer in hand teaches the player and a bot, but not the HR', async ({ page }) => {
  const learnt = await page.evaluate(() => {
    const { arena, play } = window
    // A new level would open the cards and stop the time, a burnt one learns nothing.
    Object.assign(arena.levels, { offerCards: () => {} })
    arena.shots.burnOut = () => {}
    play(360)
    arena.bots.addNewcomer = () => {}
    arena.shots.update = () => {}
    return [arena.player, arena.bots.list[0], arena.hr].map(one => {
      arena.offer.giveTo(one)
      one.experience = 0
      play(60)
      return one.experience
    })
  })
  expect(learnt[0]).toBeCloseTo(0.5, 1)
  expect(learnt[1]).toBeCloseTo(0.5, 1)
  expect(learnt[2]).toBe(0)
})

test('the longer the offer is held, the harder everybody hits: losing it for a moment does not help, a break does', async ({ page }) => {
  const lost = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    arena.bots.addNewcomer = () => {}
    arena.hrBehaviour.update = () => {}
    const hit = () => {
      player.health = player.maxHealth
      player.untouchableUntil = 0
      arena.shots.hit({ from: hr, damage: 1, velocityX: 1 }, player)
      return player.maxHealth - player.health
    }
    const before = hit()
    arena.offer.giveTo(player)
    const fresh = hit()
    player.untouchableUntil = Infinity
    arena.levels.gainExperience = () => {}
    play(60 * 9)
    const envied = hit()
    arena.offer.giveTo(hr)
    arena.offer.giveTo(player)
    const again = hit()
    arena.offer.giveTo(hr)
    player.untouchableUntil = Infinity
    play(60 * 8)
    arena.offer.giveTo(player)
    return [before, fresh, envied, again, hit()]
  })
  expect(lost).toEqual([1, 1, 2, 2, 1])
})

test('E finds the new owner when the offer changes hands on the way', async ({ page }) => {
  const near = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    player.untouchableUntil = Infinity
    const alive = () => arena.bots.list.filter(bot => !bot.isBurnt)
    while (alive().length < 2) play(1)
    arena.bots.addNewcomer = () => {}
    arena.shots.update = () => {}
    const [first, second] = alive()
    arena.offer.giveTo(first)
    arena.skills.use('E')
    play(5)
    arena.shots.burnOut(first, hr)
    arena.offer.giveTo(second)
    play(20)
    return Math.hypot(player.x - second.x, player.y - second.y)
  })
  expect(near).toBeLessThan(260)
})

test('a round leaves a log, an abandoned one too', async ({ page }) => {
  const logs = await page.evaluate(() => {
    const { game, arena, play } = window, logs: IRoundLog[] = []
    game.events.on('round-log', (log: IRoundLog) => logs.push(structuredClone(log)))
    play(300)
    arena.offer.giveTo(arena.player)
    play(60)
    arena.leave()
    arena.leave()
    window.autoplay(1)
    return logs
  })
  expect(logs.map(({ outcome }) => outcome)).toEqual(['left', 'finished'])
  expect(logs[0].held).toBeGreaterThan(0.5)
  expect(logs[0].events).toContainEqual([expect.any(Number), 'offer', { to: 'Вы' }])
  expect(logs[1].events.filter(([, what]) => what === 'state').length).toBeGreaterThan(55)
})

test('with the offer Q and E protect, and the shield sends words back', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    arena.bots.addNewcomer = () => {}
    play(150)
    // The words of the player would meet the word of the HR halfway.
    arena.playerControl.update = () => {}
    arena.shots.list = []
    arena.offer.giveTo(player)
    player.untouchableUntil = 0
    arena.skills.use('Q')
    const health = player.health
    player.hitbox.body.reset(1390, 1670)
    hr.hitbox.body.reset(1700, 1670)
    arena.shots.throwWord({ from: hr, to: player, speed: 400 }, 'Отказ')
    const shot = arena.shots.list.at(-1)!
    let bounced = false
    // The HR may have a shield too and send the word back once more.
    for (let i = 0; i < 60; i++) {
      play(1)
      bounced ||= shot.from === player
    }
    const { x } = player
    arena.skills.use('E')
    return { lost: health - player.health, bounced, moved: Math.abs(player.x - x) > 500 }
  })
  expect(result).toEqual({ lost: 0, bounced: true, moved: true })
})

for (const [name, runs, lost] of [['hits whoever stands still', false, 1], ['misses whoever runs away', true, 0]] as const) {
  test(`the test task of the HR ${name}`, async ({ page }) => {
    const result = await page.evaluate(runs => {
      const { arena, play } = window, { player, hr } = arena
      arena.bots.addNewcomer = () => {}
      arena.shots.throwVolley = () => {}
      play(150)
      player.hitbox.body.reset(1390, 1670)
      hr.hitbox.body.reset(1800, 1670)
      arena.offer.giveTo(player)
      player.untouchableUntil = 0
      play(2)
      const given = arena.hrBehaviour.testTasks.length
      arena.playerControl.keys.LEFT.isDown = runs
      play(70)
      return { given, lost: player.maxHealth - player.health, left: arena.hrBehaviour.testTasks.length }
    }, runs)
    expect(result).toEqual({ given: 1, lost, left: 0 })
  })
}

test('the HR with the offer hides behind filters, then ignores everybody and is gone', async ({ page }) => {
  const result = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    arena.bots.addNewcomer = () => {}
    play(240)
    hr.health = Math.floor(hr.maxHealth * 0.6)
    play(1)
    const shield = hr.shieldUntil > arena.elapsedSeconds
    const x = hr.x, y = hr.y
    hr.health = Math.floor(hr.maxHealth * 0.3)
    play(1)
    return { shield, moved: Math.hypot(hr.x - x, hr.y - y) > 500, away: Math.hypot(hr.x - player.x, hr.y - player.y) > 500, holds: arena.offer.isHeldBy(hr) }
  })
  expect(result).toEqual({ shield: true, moved: true, away: true, holds: true })
})

test('the second burnout makes the player red', async ({ page }) => {
  const red = await page.evaluate(() => [1, 2].map(() => {
    window.arena.shots.burnOut(window.arena.player, window.arena.hr)
    window.play(100)
    return window.arena.player.isFurious
  }))
  expect(red).toEqual([false, true])
})

const isPaused = (page: Page) => page.evaluate(() => { const was = window.arena.elapsedSeconds; window.play(30); return window.arena.elapsedSeconds === was })

test('keys pressed together with Cmd, Alt or Shift stay in the game', async ({ page }) => {
  await page.evaluate(() => window.addEventListener('keydown', event => { document.body.dataset.blocked = `${document.body.dataset.blocked ?? ''}${event.defaultPrevented ? 1 : 0}` }))
  for (const key of ['Meta+ArrowLeft', 'Alt+ArrowLeft', 'Meta+KeyD', 'Control+KeyS', 'Shift+Space', 'Tab']) {
    await page.evaluate(() => { document.body.dataset.blocked = '' })
    await page.keyboard.press(key)
    expect(await page.evaluate(() => document.body.dataset.blocked!.at(-1)), key).toBe('1')
  }
})

test('the player still runs while Shift is held', async ({ page }) => {
  await page.keyboard.down('Shift')
  await page.keyboard.down('KeyD')
  const moved = await page.evaluate(() => { const { x } = window.arena.player; window.play(20); return window.arena.player.x - x })
  expect(moved).toBeGreaterThan(50)
})

test('leaving the page asks first, but only during a round', async ({ page }) => {
  const asks = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  expect(await asks()).toBe(true)
  await page.evaluate(() => { window.arena.elapsedSeconds = 89.9; window.play(12) })
  await expect(endWindow(page)).toBeVisible()
  expect(await asks()).toBe(false)
})

test('a lost focus pauses the round, the button goes on', async ({ page }) => {
  expect(await isPaused(page)).toBe(false)
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')) })
  await expect(page.getByRole('heading', { name: 'Пауза' })).toBeVisible()
  expect(await isPaused(page)).toBe(true)
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  expect(await isPaused(page)).toBe(false)
})

test('Esc pauses and goes on, and does not touch the choice of an upgrade', async ({ page }) => {
  const escape = async () => { await page.keyboard.press('Escape'); await page.evaluate(() => window.play(1)) }
  await escape()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeVisible()
  expect(await isPaused(page)).toBe(true)
  await escape()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  await page.evaluate(() => { while (!window.arena.levels.choices.length) window.arena.levels.gainExperience(window.arena.player) })
  await escape()
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  await expect(levelWindow(page)).toBeVisible()
})

test('a round can be started again from the pause', async ({ page }) => {
  await page.evaluate(() => { window.play(300); window.dispatchEvent(new Event('blur')) })
  await page.getByRole('button', { name: 'Начать заново' }).click()
  await page.evaluate(() => window.play(2))
  await expect(page.getByRole('dialog', { name: 'Пауза' })).toBeHidden()
  expect(await page.evaluate(() => window.arena.elapsedSeconds)).toBeLessThan(1)
  expect(await isPaused(page)).toBe(false)
})

test('on a computer the applications fly at the closest rival, wherever the mouse is', async ({ page }) => {
  const canvasBox = await page.locator('canvas').boundingBox()
  const { x, y, width } = canvasBox!
  await page.evaluate(() => {
    const { arena, play } = window
    arena.bots.addNewcomer = () => {}
    arena.hrBehaviour.update = () => {}
    arena.player.hitbox.body.reset(2000, 1677)
    arena.hr.hitbox.body.reset(2500, 1677)
    play(120, 60, true)
  })
  await page.mouse.move(x + width * 0.1, y + 200)
  const sides = await page.evaluate(() => {
    const { arena, play } = window
    arena.shots.list = []
    play(30)
    return arena.shots.list.filter(({ from }) => from === arena.player).map(({ velocityX }) => Math.sign(velocityX))
  })
  expect(sides).toContain(1)
  expect(sides).not.toContain(-1)
})

test('every vacancy fits its card in both languages', async ({ page }) => {
  const lines = [ru, en].flatMap(({ game }) => game.vacancies.flatMap(([title, note], i) => {
    const room = PLATFORMS[i].width - VACANCY_TEXT.side * 2
    return [{ text: title, font: `bold ${VACANCY_TEXT.title}px Arial`, room }, { text: note, font: `${VACANCY_TEXT.note}px Arial`, room }]
  }))
  const tooLong = await page.evaluate(lines => {
    const context = document.createElement('canvas').getContext('2d')!
    return lines.filter(({ text, font, room }) => {
      context.font = font
      return context.measureText(text).width > room
    })
  }, lines)
  expect(tooLong).toEqual([])
})

test('in a narrow window the cards stand one under another and nothing leaves them', async ({ page }) => {
  await page.setViewportSize({ width: 759, height: 806 })
  // A card under the pointer is turned a little.
  await page.mouse.move(0, 0)
  await page.evaluate(() => {
    const { levels, player } = window.arena
    player.takenUpgrades.clear()
    levels.choices = []
    levels.giveUpgrade(player)
  })
  const cards = page.getByRole('dialog').getByRole('button', { name: /./ }).filter({ has: page.locator('strong') })
  await expect(cards).toHaveCount(3)
  const places = await cards.evaluateAll(elements => elements.map(element => {
    const { left, right } = element.getBoundingClientRect()
    const insides = [...element.querySelectorAll('strong, span')].map(inside => inside.getBoundingClientRect())
    return { left, isOverflown: insides.some(inside => inside.left < left || inside.right > right) }
  }))
  expect(new Set(places.map(({ left }) => Math.round(left))).size).toBe(1)
  expect(places.some(({ isOverflown }) => isOverflown)).toBe(false)
})

test('the pointer to the offer does not cover the face of the holder at the top of the screen', async ({ page }) => {
  const shift = await page.evaluate(() => {
    const { arena, play } = window
    const { hr, offer, player, hud, cameras } = arena
    arena.bots.addNewcomer = () => {}
    hr.stunnedUntil = Infinity
    player.untouchableUntil = Infinity
    if (!offer.isHeldBy(hr)) offer.giveTo(hr)
    play(30)
    hr.hitbox.body.setAllowGravity(false).reset(cameras.main.scrollX + 700, cameras.main.scrollY + 170)
    play(2)
    const icon = hud['offerPointerIcon']
    return { isVisible: icon.visible, x: Math.abs(icon.x - (hr.x - cameras.main.scrollX)) }
  })
  expect(shift.isVisible).toBe(true)
  expect(shift.x).toBeGreaterThan(80)
})

test('every contender throws a thing of its own and is hit by nothing wider than it looks', async ({ page }) => {
  await freezeRivals(page)
  const thrown = await page.evaluate(() => {
    const { bots, shots, player, texts } = window.arena
    return [0, 1, 2, 3].map(index => {
      shots.throwWord({ from: bots.addContender(index), to: player, speed: 10 }, texts.pitches[0])
      const { image, halfWidth } = shots.list.at(-1)!
      return { thing: image.texture.key.split(':')[1], isHonest: halfWidth * 2 <= image.frame.width / 2 }
    })
  })
  expect(thrown).toEqual(['bill', 'card', 'token', 'medal'].map(thing => ({ thing, isHonest: true })))
})

test('behind the menu all the contenders run after the HR and throw things of their own', async ({ page }) => {
  await page.evaluate(() => window.game.scene.stop('arena').start('menu-background'))
  const seen = await page.evaluate(() => {
    const keys = new Set<string>()
    window.play(1)
    const { list } = window.game.scene.getScene('menu-background').children
    for (let i = 0; i < 900; i++) {
      window.play(1)
      for (const child of list) if ('texture' in child) keys.add((child as Phaser.GameObjects.Image).texture.key.split(':').slice(0, 2).join(':'))
    }
    return [...keys]
  })
  const torsos = ['nephew', 'careerist', 'vibeCoder', 'goldenChild'].map(id => `contender-torso:${id}`)
  const things = ['bill', 'card', 'token', 'medal'].map(thing => `thrown:${thing}`)
  expect(seen).toEqual(expect.arrayContaining([...torsos, ...things]))
})

test('whoever is far behind the edge of the screen is not drawn and is back as soon as the camera comes', async ({ page }) => {
  const seen = await page.evaluate(() => {
    const { arena, play } = window, { player, hr } = arena
    const isHrDrawn = () => arena.children.list.some(child => {
      const { visible, texture } = child as Phaser.GameObjects.Image
      return visible && texture?.key.startsWith('hr-head')
    })
    const drawnAt = (x: number) => {
      hr.hitbox.body.reset(x, player.y)
      play(3, 60, true)
      return isHrDrawn()
    }
    player.hitbox.body.reset(800, 1600)
    play(120, 60, true)
    return { close: drawnAt(900), far: drawnAt(4500), closeAgain: drawnAt(900) }
  })
  expect(seen).toEqual({ close: true, far: false, closeAgain: true })
})
