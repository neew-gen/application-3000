export interface IRoundLog {
  outcome: 'finished' | 'left'
  winner?: string
  winnerIs?: 'player' | 'hr' | 'bot'
  seconds: number
  held: number
  rivalsBurnt: number
  level: number
  difficulty: number
  events: [second: number, what: string, details?: unknown][]
}
