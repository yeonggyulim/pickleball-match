import type { Player, PlayerStat, Round } from '../types'

export function computeStats(players: Player[], rounds: Round[]): PlayerStat[] {
  const map = new Map<string, PlayerStat>()
  players.forEach((p) =>
    map.set(p.id, {
      player: p,
      games: 0,
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      diff: 0,
      winRate: 0,
    }),
  )
  for (const round of rounds) {
    for (const m of round.matches) {
      if (!m.done || m.scoreA === m.scoreB) continue
      const aWon = m.scoreA > m.scoreB
      const teams = [
        { ids: m.teamA, for: m.scoreA, against: m.scoreB, won: aWon },
        { ids: m.teamB, for: m.scoreB, against: m.scoreA, won: !aWon },
      ]
      for (const t of teams) {
        for (const id of t.ids) {
          const s = map.get(id)
          if (!s) continue
          s.games += 1
          if (t.won) s.wins += 1
          else s.losses += 1
          s.pointsFor += t.for
          s.pointsAgainst += t.against
          s.diff = s.pointsFor - s.pointsAgainst
        }
      }
    }
  }
  return [...map.values()]
    .map((s) => ({ ...s, winRate: s.games > 0 ? s.wins / s.games : 0 }))
    .sort((a, b) => {
      if (b.winRate !== a.winRate) return b.winRate - a.winRate
      if (b.diff !== a.diff) return b.diff - a.diff
      if (b.wins !== a.wins) return b.wins - a.wins
      return a.player.name.localeCompare(b.player.name, 'ko')
    })
}

export function totalMatches(rounds: Round[]): number {
  return rounds.reduce((sum, r) => sum + r.matches.filter((m) => m.done).length, 0)
}
