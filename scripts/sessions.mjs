/** What the last rounds looked like: npm run sessions, or npm run sessions -- 20 */
import { readFile, readdir } from 'node:fs/promises'

const files = (await readdir('sessions').catch(() => [])).filter(name => name.endsWith('.json')).sort().slice(-Number(process.argv[2] ?? 10))
if (!files.length) console.log('No rounds yet: play with npm run dev or npm run play')
const fixed = list => list.map(one => one.toFixed(0)).join(', ') || '-'
for (const file of files) {
  const { outcome, winner, news, seconds, held, wins, rivalsBurnt = wins, level, events } = JSON.parse(await readFile(`sessions/${file}`, 'utf8'))
  const of = what => events.filter(one => one[1] === what), streaks = [], gaps = []
  let taken, lost
  for (const [at, what, details] of events) {
    if (what === 'offer' && details.to === 'Вы') { taken = at; if (lost !== undefined) gaps.push(at - lost) }
    if (what === 'lost' && details.from === 'Вы') { streaks.push(at - taken); lost = at; taken = undefined }
  }
  if (taken !== undefined) streaks.push(seconds - taken)
  const hits = of('hit').map(one => one[2]), states = of('state').map(one => one[2])
  console.log(`\n${file.slice(0, 19)}  ${outcome === 'left' ? `left at ${seconds.toFixed(0)} s` : winner === 'Вы' ? 'WON' : `lost to ${winner}`}  ${news ?? ''}
  offer      ${held.toFixed(0)} s in total, streaks: ${fixed(streaks)}; got it back after: ${fixed(gaps)}
  fight      ${rivalsBurnt} burnt, ${of('burn').filter(one => one[2].who === 'Вы').length} burnouts, ${hits.length} hits taken for ${hits.reduce((sum, one) => sum + one.damage, 0)} health, attackers on average ${(states.reduce((sum, one) => sum + one.attackers, 0) / (states.length || 1)).toFixed(1)}
  level ${String(level).padEnd(4)} ${of('card').map(one => one[2]).join(', ') || '-'}
  skills     ${Object.entries(Object.groupBy(of('skill'), one => one[2])).map(([name, uses]) => `${name} ${uses.length}`).join(', ') || '-'}`)
}
