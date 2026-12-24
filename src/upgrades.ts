import { APPLICANT, DIRECT, HR, RELOCATION, SICK_LEAVE, SPAM, SURVIVAL_LEVEL_EVERY } from './config.ts'

/** What everyone improves during a round. fireEvery is a share of the usual pause between throws. */
export const startingStats = () => ({
  health: APPLICANT.health, damage: 1, speed: APPLICANT.speed, fireEvery: 1, extraShots: 0, wordSize: 1, airJumps: 1,
  spamShots: SPAM.shots, directCooldown: DIRECT.cooldown, healEvery: Infinity,
  sickSeconds: SICK_LEAVE.seconds, sickCooldown: SICK_LEAVE.cooldown, moveCooldown: RELOCATION.cooldown,
})
export type Stats = ReturnType<typeof startingStats>
export const hrStats = (): Stats => ({ ...startingStats(), health: HR.health, speed: HR.speed })

export interface Upgrade { id: string, title: string, note: string, effect: string, max: number, apply: (stats: Stats) => void }

export const UPGRADES: Upgrade[] = [
  { id: 'health', title: 'Йога по утрам', note: 'Поза «Собака мордой в отказ»', effect: 'Здоровье +2', max: 3, apply: s => { s.health += 2 } },
  { id: 'damage', title: 'Токсичная мотивация', note: '«Если не ты, то кто? Да кто угодно»', effect: 'Урон +1', max: 2, apply: s => { s.damage += 1 } },
  { id: 'speed', title: 'Кофе вместо сна', note: 'Глаз дёргается в сторону успеха', effect: 'Бег быстрее на 20%', max: 2, apply: s => { s.speed *= 1.2 } },
  { id: 'fire', title: 'Курсы слепой печати', note: 'Печатаете не глядя. И не думая', effect: 'Кидаетесь чаще на 30%', max: 2, apply: s => { s.fireEvery /= 1.3 } },
  { id: 'extra', title: 'Откликнуться на всё', note: 'Включая вакансию директора цирка', effect: 'Ещё один отклик за бросок', max: 2, apply: s => { s.extraShots += 1 } },
  { id: 'size', title: 'Резюме на 14 страниц', note: 'Детский сад описан подробно', effect: 'Отклики крупнее на 40%', max: 2, apply: s => { s.wordSize *= 1.4 } },
  { id: 'jump', title: 'Карьерный рост', note: 'Вверх, но без повышения зарплаты', effect: 'Ещё один прыжок в воздухе', max: 1, apply: s => { s.airJumps += 1 } },
  { id: 'spam', title: 'Нейронка по подписке', note: 'Украдена у бывшего коллеги', effect: 'Нейронка пишет ещё 5 откликов', max: 2, apply: s => { s.spamShots += 5 } },
  { id: 'direct', title: 'Мама знает директора', note: 'Они вместе лежали в санатории', effect: '«В личку» готова вдвое быстрее', max: 1, apply: s => { s.directCooldown /= 2 } },
  { id: 'heal', title: 'Отпуск за свой счёт', note: 'На балконе, с ноутбуком', effect: '+1 здоровье каждые 4 секунды', max: 2, apply: s => { s.healEvery = s.healEvery === Infinity ? 4 : 2 } },
]

/** For the skills that work only with the offer in hand. Bots have no such skills.
 * All of them together must leave a gap between two sick leaves, otherwise the shield never ends. */
export const DEFENCE_UPGRADES: Upgrade[] = [
  { id: 'sick', title: 'Знакомый врач', note: 'Диагноз: аллергия на старую работу', effect: '«Больничный» дольше на 1,5 секунды', max: 1, apply: s => { s.sickSeconds += 1.5 } },
  { id: 'chronic', title: 'Хроническая усталость', note: 'Справка с открытой датой', effect: '«Больничный» готов в полтора раза быстрее', max: 1, apply: s => { s.sickCooldown /= 1.5 } },
  { id: 'move', title: 'Чемодан у двери', note: 'Внутри зарядка и обида', effect: '«Релокация» готова вдвое быстрее', max: 1, apply: s => { s.moveCooldown /= 2 } },
]
export const PLAYER_UPGRADES = [...UPGRADES, ...DEFENCE_UPGRADES]

export const HR_UPGRADES: Upgrade[] = [
  { id: 'health', title: 'Дыхание по квадрату', note: 'Квадрат уже дымится', effect: 'Терпение +4', max: 3, apply: s => { s.health += 4 } },
  { id: 'fire', title: 'Курсы токсичного менеджмента', note: 'Сертификат в рамке', effect: 'Отказывает чаще на 25%', max: 3, apply: s => { s.fireEvery /= 1.25 } },
  { id: 'extra', title: 'Отказ по шаблону', note: 'Имя подставить забыли', effect: 'Ещё один отказ за бросок', max: 2, apply: s => { s.extraShots += 1 } },
  { id: 'speed', title: 'Корпоративный самокат', note: 'Один на весь офис', effect: 'Бег быстрее на 12%', max: 2, apply: s => { s.speed *= 1.12 } },
  { id: 'size', title: 'Отказ с большой буквы', note: 'С очень большой', effect: 'Отказы крупнее на 35%', max: 2, apply: s => { s.wordSize *= 1.35 } },
]
export const shoutOf = (upgrade: Upgrade) => `${upgrade.title}!`

/** Rivals to burn out for the next level: 2, 3, 4… */
export const levelCost = (level: number) => level + 1

export const offerUpgrades = (taken: Map<string, number>, from: Upgrade[] = UPGRADES, random: () => number = Math.random): Upgrade[] => {
  const left = from.filter(one => (taken.get(one.id) ?? 0) < one.max)
  const chosen: Upgrade[] = []
  while (chosen.length < 3 && left.length) chosen.push(...left.splice(Math.floor(random() * left.length), 1))
  return chosen
}

/** What helps to survive rather than to burn others out. */
export const SURVIVAL_UPGRADES = [...UPGRADES.filter(({ id }) => id === 'health' || id === 'heal'), ...DEFENCE_UPGRADES]
const ATTACK_UPGRADES = UPGRADES.filter(one => !SURVIVAL_UPGRADES.includes(one))

/** Three cards for the player who has just reached this level. */
export const playerCards = (taken: Map<string, number>, level: number, random: () => number = Math.random): Upgrade[] => {
  const attack = offerUpgrades(taken, ATTACK_UPGRADES, random), survival = offerUpgrades(taken, SURVIVAL_UPGRADES, random)
  const [first, second] = (level - 1) % SURVIVAL_LEVEL_EVERY ? [attack, survival] : [survival.slice(0, 2), attack]
  return [...first, ...second].slice(0, 3)
}
