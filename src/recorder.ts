/** What happened in one round, second by second: to see why it was too easy or too hard. No personal data. */
export interface RoundLog { outcome: 'finished' | 'left', winner?: string, seconds: number, held: number, wins: number, level: number, events: [second: number, what: string, details?: unknown][] }

/** The local server puts it into sessions/, see vite.config.ts. Browsers driven by tests are not players. */
export const sendRound = (log: RoundLog) => {
  if (navigator.webdriver) return
  // keepalive: the round is often left together with the page.
  fetch('/api/sessions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(log), keepalive: true }).catch(() => {})
}
