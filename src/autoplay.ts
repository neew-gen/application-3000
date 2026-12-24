import type Phaser from 'phaser'
import type { Arena } from './Arena.ts'
import { APPLICANT } from './config.ts'

let frame = 1000 / 60

/** Development only: plays whole rounds in a second to check the balance. In the console: autoplay(10). */
export const makeAutoplay = (game: Phaser.Game) => {
  let clock = performance.now() + 1e6
  /** Without drawing: nobody looks, and drawing takes most of the time. */
  const step = () => game.headlessStep(clock += frame, frame)
  const arena = () => game.scene.getScene('arena') as Arena

  /** A mediocre player: runs to the offer, shoots the closest rival, uses skills when ready, hardly dodges. */
  const run = (seconds: number, camper: boolean, favourites: string[]) => {
    let burns = 0, attackers = 0, frames = 0, seen = 0
    const owners: string[] = []
    while (!arena().over && arena().time_ < seconds) {
      const { choices } = arena()
      if (choices.length) arena().choose((choices.find(({ id }) => favourites.includes(id)) ?? choices[Math.floor(Math.random() * choices.length)]).id)
      const scene = arena(), { player, holder, time_, bots } = scene, had = holder, burnt = player.burnt
      if (!burnt) {
        if (holder === player) {
          if (camper) {
            player.run(0, time_)
            scene.useSkill('E')
            if (player.health < player.maxHealth) scene.useSkill('Q')
          }
          else scene['runAway'](player, [scene.hr, ...bots])
          if (!camper && player.health < player.maxHealth) scene.useSkill(Math.random() < 0.5 ? 'Q' : 'E')
        }
        else {
          const to = holder ?? scene['offer'], side = to.x < player.x ? 1 : -1
          player.goTo(to.x + (holder ? side * 220 : 0), to.y, time_)
        }
        // The scene reads the keys again, so the chosen way goes through them.
        const keys = scene['keys'], { x: way } = player.box.body.velocity
        keys.RIGHT.isDown = way > 0
        keys.LEFT.isDown = way < 0
        if (holder && holder !== player && player.health > 2) scene.useSkill('E')
        const rivals = scene.everyone.filter(one => one !== player && !(one as { burnt?: boolean }).burnt && !(one === scene.hr && holder !== scene.hr))
        const far = (one: { x: number, y: number }) => Math.hypot(one.x - player.x, one.y - player.y)
        const [prey] = rivals.sort((a, b) => far(a) - far(b))
        if (prey && far(prey) < 600 && time_ >= player.nextShot) {
          scene['volley'](player, { x: prey.x + (Math.random() - 0.5) * 120, y: prey.y + (Math.random() - 0.5) * 120 }, APPLICANT.shotSpeed, ['Добрый вечер!'])
          player.nextShot = time_ + APPLICANT.fireEvery * player.stats.fireEvery * 1.3
        }
      }
      step()
      attackers += bots.filter(bot => bot.target === player).length
      seen += bots.filter(bot => Math.abs(bot.x - player.x) < 800 && Math.abs(bot.y - player.y) < 450).length
      frames++
      if (arena().holder && arena().holder !== had) owners.push(`${Math.round(time_)}:${arena().holder!.name.replace('Кандидат ', '')}`)
      if (!burnt && player.burnt) burns++
    }
    return { burns, owners, attackers: Math.round(attackers / frames * 10) / 10, seen: Math.round(seen / frames * 10) / 10 }
  }
  const restart = () => {
    game.scene.stop('arena')
    game.scene.start('arena')
    step()
    step()
  }

  /** A camper relocates with the offer at once, then stands still and shoots. Favourites: upgrades to take whenever they come. */
  return (rounds: number, camper = false, seconds = Infinity, fps = 60, favourites: string[] = []) => {
    frame = 1000 / fps
    game.loop.sleep()
    const results = Array.from({ length: rounds }, () => {
      restart()
      const { burns, owners, attackers, seen } = run(seconds, camper, favourites), { held, lastHolder, wins } = arena(), time = (name: string) => Math.round((held.get(name) ?? 0) * 10) / 10
      return { winner: lastHolder, hr: time('HR'), you: time('Вы'), burns, wins, level: arena().player.level, hrLevel: arena().hr.level, topBot: Math.max(...arena().bots.map(bot => bot.level)), attackers, seen, changes: owners.length, hrBack: owners.filter(one => one.endsWith('HR')).join(' '), first: owners[0] }
    })
    game.loop.wake()
    return results
  }
}
