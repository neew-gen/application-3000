/** Every number of the balance lives here. Checked by autoplay(), see autoplay.ts. */
export const VIEW = { width: 1600, height: 900, header: 80 }
/** Three screens wide, two screens high. */
export const WORLD = { width: 4800, height: 1840, ground: 1750 }
export const GRAVITY = 2000

export const ROUND = { seconds: 60, sirenAt: 10 }

/** How many applicants are on the map at a given second, the player included. Linear between the points. */
export const CROWD: [second: number, applicants: number][] = [[0, 1], [4, 1], [5, 3], [18, 20], [30, 30]]

/** Health is counted in hits: any word takes one. */
export const APPLICANT = {
  health: 4, healedByWin: 2, speed: 390, botSpeed: [230, 310], jump: 860, secondJump: 780,
  fireEvery: 0.3, botFireEvery: [0.9, 1.7], shotSpeed: 560, botShotSpeed: 360, respawn: 1.5,
}
export const HR = { health: 16, speed: 260, angrySpeed: 305, fireEvery: 1.1, angryFireEvery: 0.8, shotSpeed: 400 }
/** The HR chases the holder without coming closer than this: words need room to fly. */
export const HR_KEEPS_AWAY = 300
/** With the offer, when there is less health than this share: a shield that sends words back, and a jump away from everybody. */
export const FILTERS = { cooldown: 14, health: 0.7, seconds: 2 }
export const IGNORE = { cooldown: 14, health: 0.4 }
/** Without the offer: a form falls where the holder stood when it was given out. Run away in time and it misses. */
export const TASK = { cooldown: 5, warning: 0.9, fall: 0.3, height: 520, reach: 85, damage: 1 }
export const OFFER = { safeAfterPickup: 2, noPickupAfterDrop: 0.6, flight: 1500 }
/** The mouse only has to be this close to a rival: the words find the way themselves. */
export const AIM_HELP = 200

/** How many bots may attack one victim at a time. This is what turns a brawl into duels. */
export const ATTACKERS = { usual: 2, offerHolder: 3, hr: 4, player: 6 }
export const SIGHT = 900
/** Bots see the player as if the player stood this much closer: a duel should always find you. */
export const PLAYER_BAIT = 350

/** While the player holds the offer the closest bots go mad now and then: faster, angrier, some jump right behind.
 * fireEvery is for the mad player too. */
export const RAGE = { after: 2, every: [5, 7], bots: 7, jumpers: 3, seconds: 5, speed: 1.6, fireEvery: 0.6 }

/** The player goes mad too: after every second burnout comes back red for a while. */
export const PLAYER_RAGE = { burnouts: 2, seconds: 6, speed: 1.25 }

export const SPAM = { cooldown: 6, shots: 7, every: 0.09, spread: 0.13, botWarning: 0.6 }
export const DIRECT = { cooldown: 7, warning: 0.35, botWarning: 0.7, behind: 120 }
/** Instead of the two above while the player holds the offer: to survive, not to attack. */
export const SICK_LEAVE = { cooldown: 8, seconds: 2.5 }
export const RELOCATION = { cooldown: 7 }
export const BOT_SKILL_EVERY = [6, 13]
/** A bot that comes at this second may already have one upgrade, at twice this second two, and so on. */
export const NEWCOMER_LEVEL_EVERY = 11
/** Seconds with the offer that teach as much as one rival burnt out. The HR gets nothing for it. */
export const HOLD_EXPERIENCE_EVERY = 4
/** After every so many seconds with the offer each hit on the holder takes one more, up to max times.
 * Without the offer the envy goes down as fast as it grew: losing it for a moment does not help, a real break does. */
export const ENVY = { every: 5, max: 4 }
/** At every such level two of the three cards are about survival, at the others all are about attack: otherwise nobody takes attack. */
export const SURVIVAL_LEVEL_EVERY = 2
/** The HR learns faster: there is only one of them against thirty. */
export const HR_EXPERIENCE = 2

const TITLES = [
  ['Джун, опыт от 10 лет', 'Зарплата: обсудим, но не с вами'], ['Менеджер по менеджерам', 'Ищем срочно. Уже третий год'], ['Стажёр на всё', 'Дружный коллектив, печеньки'],
  ['Спасибо за интерес!', 'Но мы взяли племянника'], ['Резюме обновлено', '14 раз за сегодня. Просмотров: 0'], ['Удалённо, но в офисе', 'Пять дней в неделю'],
  ['Курьер с высшим образованием', 'Красный диплом обязателен'], ['Зарплата до 300 000', 'Вьетнамских донгов'], ['Ваш отклик просмотрен', 'И забыт'],
  ['Мы как семья', 'Уйти нельзя'], ['Оператор нейросети', 'Нажимать «Попробуй ещё раз»'], ['Ищем единорога', 'Рог свой'],
  ['Без опыта', 'Опыт от трёх лет'], ['Тестовое на 40 часов', 'Оплачивается опытом'], ['Гибкий график', 'Гнуться будете вы'],
  ['Руководитель себя', 'Подчинённых нет, виноваты вы'], ['Собеседование: 9 этапов', 'Последний с мамой директора'], ['Вакансия закрыта', 'Но откликаться можно'],
  ['Молодая команда', 'Старая не выдержала'], ['Белая зарплата', 'Остальное в темноте'], ['Срочно!!!', 'Ответим через полгода'],
  ['Дизайнер-бухгалтер', 'И немного сантехник'], ['Вы нам подходите', 'Ой, это не вам'], ['Плюшки', 'Одна на отдел'],
  ['Работа мечты', 'Чужой'], ['Рассмотрим всех', 'Издалека'], ['Архив откликов', 'Здесь лежите вы'],
]
/** Rows of vacancy cards, bottom to top. Each next row is within a double jump and shifted sideways. */
const ROWS: [y: number, cards: [x: number, w: number][]][] = [
  [1530, [[120, 560], [1080, 620], [2090, 620], [3040, 560], [4080, 560]]],
  [1300, [[620, 560], [1560, 600], [2560, 640], [3560, 580]]],
  [1070, [[80, 600], [1080, 540], [2060, 680], [3080, 540], [4120, 600]]],
  [840, [[560, 580], [1580, 540], [2620, 540], [3560, 640]]],
  [610, [[100, 540], [1040, 620], [2080, 640], [3060, 600], [4100, 580]]],
  [380, [[600, 520], [1580, 560], [2560, 600], [3580, 540]]],
]
/** Applicants jump through the cards from below and drop down with the down key. */
export const PLATFORMS = ROWS.flatMap(([y, cards]) => cards.map(([x, w]) => ({ x, y, w }))).map((card, i) => ({ ...card, h: 90, title: TITLES[i][0], note: TITLES[i][1] }))
