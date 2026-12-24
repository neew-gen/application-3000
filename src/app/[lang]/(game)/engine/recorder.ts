export interface IRoundLog { outcome: 'finished' | 'left', winner?: string, seconds: number, held: number, rivalsBurnt: number, level: number, events: [second: number, what: string, details?: unknown][] }

export const sendRound = (log: IRoundLog) => {
  if (process.env.NODE_ENV !== 'development' || navigator.webdriver) return
  // keepalive: the round is often left together with the page.
  fetch('/api/sessions/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(log), keepalive: true }).catch(() => {})
}
