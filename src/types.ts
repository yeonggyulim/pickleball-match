export type Mode = 'doubles' | 'singles'

export interface Player {
  id: string
  name: string
}

export interface Settings {
  courts: number
  mode: Mode
  targetScore: 11 | 15
}

export interface Match {
  id: string
  court: number
  teamA: string[]
  teamB: string[]
  scoreA: number
  scoreB: number
  done: boolean
}

export interface Round {
  id: string
  matches: Match[]
  resting: string[]
}

export interface PlayerStat {
  player: Player
  games: number
  wins: number
  losses: number
  pointsFor: number
  pointsAgainst: number
  diff: number
  winRate: number
}

export interface SavedState {
  version: number
  title: string
  date: string
  players: Player[]
  settings: Settings
  rounds: Round[]
  currentRound: number
}

export type Tab = 'setup' | 'schedule' | 'score' | 'rank'
