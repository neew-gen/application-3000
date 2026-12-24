import Phaser from 'phaser'
import { Arena, type RoundEnd } from './Arena.ts'
import { GRAVITY, VIEW } from './config.ts'
import { sendRound, type RoundLog } from './recorder.ts'
import { babble, unlockSound } from './sound.ts'
import './style.css'
import { makeTextures } from './textures.ts'
import type { Upgrade } from './upgrades.ts'

const find = (id: string) => document.getElementById(id)!
const start = find('start'), end = find('end'), go = find('go') as HTMLButtonElement

if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) document.body.classList.add('phone')

const arena = () => game.scene.getScene('arena') as Arena
const inRound = () => game.scene.isActive('arena') && !arena().over

/** In a hot fight Cmd, Alt or Tab get pressed by accident, and the browser goes back, opens a search, saves the page. */
const GAME_KEYS = /^(Arrow(Left|Right|Up|Down)|Key[ADWSFQEM]|Space|Enter|Tab)$/
const keepInGame = () => {
  // Phaser ignores what is already prevented, so this listener has to come after its own: called when Phaser is ready.
  window.addEventListener('keydown', event => { if (inRound() && arena().running && GAME_KEYS.test(event.code)) event.preventDefault() })
  // The side buttons of a mouse mean "back" and "forward".
  window.addEventListener('mouseup', event => { if (event.button > 2 && inRound()) event.preventDefault() })
  window.addEventListener('pagehide', () => { if (inRound()) arena().leave() })
  window.addEventListener('beforeunload', event => { if (inRound()) event.preventDefault() })
}

class Boot extends Phaser.Scene {
  constructor() { super('boot') }
  async create() {
    try { await makeTextures(this.textures) }
    catch (error) {
      go.textContent = 'Принтер сломался. Обновите страницу'
      throw error
    }
    keepInGame()
    go.disabled = false
    go.textContent = 'Откликнуться'
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: VIEW.width, height: VIEW.height, backgroundColor: '#dfe4ee',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // Physics goes with the screen: at 60 steps on a 120 Hz screen the runner trembles against the camera and looks blurred.
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, fixedStep: false } },
  scene: [Boot, Arena],
})
if (import.meta.env.DEV) void import('./autoplay.ts').then(({ makeAutoplay }) => Object.assign(window, { game, autoplay: makeAutoplay(game) }))

const play = () => {
  unlockSound()
  start.hidden = true
  end.hidden = true
  find('level').hidden = true
  find('pause').hidden = true
  game.scene.stop('arena')
  game.scene.start('arena')
}
go.addEventListener('click', play)
find('again').addEventListener('click', play)
find('restart').addEventListener('click', play)
find('resume').addEventListener('click', () => arena().resume())
game.events.on('round-log', (log: RoundLog) => sendRound(log))
game.events.on('paused', () => {
  find('pause').hidden = false
  find('resume').focus()
})
game.events.on('resumed', () => { find('pause').hidden = true })

// ---------- a new level: the game waits for one of three cards ----------
const levelUp = find('level'), cards = find('upgrades')
/** The player is still clicking at rivals when the cards appear, so the first moment does not count. */
let cardsReadyAt = 0
const choose = (id: string) => { if (performance.now() >= cardsReadyAt) arena().choose(id) }

game.events.on('level-up', (choices: Upgrade[], level: number) => {
  find('level-title').textContent = `Уровень ${level}. Вы выросли над собой`
  cards.replaceChildren(...choices.map(({ id, title, note, effect }) => {
    const card = document.createElement('button')
    for (const [tag, text] of [['strong', title], ['em', note], ['span', effect]]) {
      const part = document.createElement(tag)
      part.textContent = text
      card.append(part)
    }
    card.addEventListener('click', () => choose(id))
    return card
  }))
  cardsReadyAt = performance.now() + 450
  levelUp.hidden = false
})
game.events.on('level-chosen', () => { levelUp.hidden = true })
window.addEventListener('keydown', ({ code }) => {
  const card = !levelUp.hidden && /^(Digit|Numpad)[123]$/.test(code) ? cards.children[Number(code.slice(-1)) - 1] as HTMLElement | undefined : undefined
  card?.click()
})

game.events.on('round-end', ({ results, winner, wins }: RoundEnd) => {
  find('verdict').textContent = winner === 'Вы' ? 'Оффер ваш!' : winner === 'HR' ? 'Оффер остался у HR' : `Оффер забрал ${winner}`
  find('letter').textContent = `${winner === 'HR' ? 'Мы вам перезвоним.' : winner === 'Вы' ? 'Браво! Вы на голову выше всех. Внутри написано: «Вакансия закрыта».' : 'Внутри написано: «Вакансия закрыта».'} Выгорело от ваших откликов: ${wins}.`
  find('places').replaceChildren(...results.slice(0, 6).map(({ name, seconds }) => {
    const row = document.createElement('li'), time = document.createElement('span')
    row.append(name, time)
    row.classList.toggle('you', name === 'Вы')
    time.textContent = name === winner ? `последний с оффером, ${seconds.toFixed(1)} с` : `${seconds.toFixed(1)} с`
    return row
  }))
  end.hidden = false
  babble(winner === 'HR' ? 'Мы вам перезвоним' : 'Вакансия закрыта', { pitch: 95 })
})
