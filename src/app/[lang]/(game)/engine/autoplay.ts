import type Phaser from 'phaser'
import { isBurntOut } from './actors.ts'
import type { Arena } from './Arena.ts'
import { APPLICANT } from './config.ts'
import { byDistanceTo, distance } from './geometry.ts'

interface IStrategy { isCamper: boolean, favouriteUpgrades: string[] }
interface IRoundOptions extends IStrategy { seconds: number }
interface IAutoplayOptions extends Partial<IRoundOptions> { fps?: number }

const roundToTenth = (value: number) => Math.round(value * 10) / 10
const randomSpread = () => (Math.random() - 0.5) * 120

const chooseUpgrade = (arena: Arena, favouriteUpgrades: string[]) => {
  const { choices } = arena.levels
  if (!choices.length) return
  const favourite = choices.find(({ id }) => favouriteUpgrades.includes(id))
  const randomChoice = choices[Math.floor(Math.random() * choices.length)]
  arena.levels.choose((favourite ?? randomChoice).id)
}

const keepOffer = (arena: Arena, isCamper: boolean) => {
  const { player } = arena
  const isHurt = player.health < player.maxHealth
  if (isCamper) {
    player.run(0, arena.elapsedSeconds)
    arena.skills.use('E')
    if (isHurt) arena.skills.use('Q')
    return
  }
  player.runAwayFrom([arena.hr, ...arena.bots.list], arena.elapsedSeconds)
  if (isHurt) arena.skills.use(Math.random() < 0.5 ? 'Q' : 'E')
}

const chaseOffer = (arena: Arena) => {
  const { player, offer } = arena
  const { holder } = offer
  const { x, y } = holder ?? offer
  const side = x < player.x ? 1 : -1
  player.goTo(x + (holder ? side * 220 : 0), y, arena.elapsedSeconds)
  if (holder && player.health > 2) arena.skills.use('E')
}

const holdRunningKeys = (arena: Arena) => {
  const velocityX = arena.player.hitbox.body.velocity.x
  arena.playerControl.keys.RIGHT.isDown = velocityX > 0
  arena.playerControl.keys.LEFT.isDown = velocityX < 0
}

const shootClosestRival = (arena: Arena) => {
  const { player, hr, offer, elapsedSeconds } = arena
  if (elapsedSeconds < player.nextShot) return
  const [rival] = arena.everyone
    .filter(actor => actor !== player && !isBurntOut(actor) && (actor !== hr || offer.isHeldBy(hr)))
    .sort(byDistanceTo(player))
  if (!rival || distance(player, rival) >= 600) return
  const to = { x: rival.x + randomSpread(), y: rival.y + randomSpread() }
  arena.shots.throwVolley({ from: player, to, speed: APPLICANT.shotSpeed }, arena.texts.pitches)
  player.nextShot = elapsedSeconds + APPLICANT.fireEvery * player.stats.fireEvery * 1.3
}

const playFrame = (arena: Arena, { isCamper, favouriteUpgrades }: IStrategy) => {
  chooseUpgrade(arena, favouriteUpgrades)
  if (arena.player.isBurnt) return
  if (arena.offer.isHeldBy(arena.player)) keepOffer(arena, isCamper)
  else chaseOffer(arena)
  holdRunningKeys(arena)
  shootClosestRival(arena)
}

export const makeAutoplay = (game: Phaser.Game) => {
  let frameMs = 1000 / 60
  let clock = performance.now() + 1e6

  const drawNothingAndStep = () => {
    clock += frameMs
    game.headlessStep(clock, frameMs)
  }

  const startRound = () => {
    game.scene.stop('arena')
    game.scene.start('arena')
    drawNothingAndStep()
    drawNothingAndStep()
    return game.scene.getScene('arena') as Arena
  }

  const playRound = ({ seconds, ...strategy }: IRoundOptions) => {
    const arena = startRound()
    const { player, offer } = arena
    const bots = arena.bots.list
    const holderChanges: string[] = []
    let frames = 0
    let playerBurnouts = 0
    let attackersSum = 0
    let botsOnScreenSum = 0

    while (!arena.isOver && arena.elapsedSeconds < seconds) {
      const previousHolder = offer.holder
      const wasBurnt = player.isBurnt
      playFrame(arena, strategy)
      drawNothingAndStep()
      frames++
      attackersSum += bots.filter(bot => bot.target === player).length
      botsOnScreenSum += bots.filter(bot => Math.abs(bot.x - player.x) < 800 && Math.abs(bot.y - player.y) < 450).length
      if (offer.holder && offer.holder !== previousHolder) holderChanges.push(`${Math.round(arena.elapsedSeconds)}:${offer.holder.name}`)
      if (!wasBurnt && player.isBurnt) playerBurnouts++
    }

    const secondsWithOffer = (name: string) => roundToTenth(offer.secondsHeld.get(name) ?? 0)
    return {
      winner: offer.lastHolderName,
      hrSeconds: secondsWithOffer('HR'),
      playerSeconds: secondsWithOffer(player.name),
      playerBurnouts,
      rivalsBurnt: arena.rivalsBurnt,
      playerLevel: player.level,
      hrLevel: arena.hr.level,
      topBotLevel: Math.max(...bots.map(bot => bot.level)),
      averageAttackers: roundToTenth(attackersSum / frames),
      averageBotsOnScreen: roundToTenth(botsOnScreenSum / frames),
      holderChanges,
    }
  }

  return (rounds: number, { seconds = Infinity, isCamper = false, favouriteUpgrades = [], fps = 60 }: IAutoplayOptions = {}) => {
    frameMs = 1000 / fps
    game.loop.sleep()
    const results = Array.from({ length: rounds }, () => playRound({ seconds, isCamper, favouriteUpgrades }))
    game.loop.wake()
    return results
  }
}
