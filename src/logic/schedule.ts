import type { Player, Round, Settings } from '../types'

export const uid = () => Math.random().toString(36).slice(2, 9)

export const playersPerCourt = (settings: Settings) => (settings.mode === 'doubles' ? 4 : 2)

export function effectiveCourts(playerCount: number, settings: Settings): number {
  const per = playersPerCourt(settings)
  return Math.max(0, Math.min(settings.courts, Math.floor(playerCount / per)))
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function addWeight(map: Map<string, number>, key: string, w: number) {
  map.set(key, (map.get(key) ?? 0) + w)
}

/**
 * 이전 라운드들의 파트너/상대 조합에 최근 라운드일수록 큰 가중치를 준 기록.
 */
function buildHistory(rounds: Round[], beforeIndex: number) {
  const partner = new Map<string, number>()
  const opponent = new Map<string, number>()
  const perRound = rounds.slice(0, Math.max(0, beforeIndex))
  perRound.forEach((round, i) => {
    const distance = perRound.length - i // 1 = 직전 라운드
    const w = distance === 1 ? 2.2 : distance === 2 ? 1.5 : 1
    for (const m of round.matches) {
      const a = m.teamA
      const b = m.teamB
      for (let x = 0; x < a.length; x++) {
        for (let y = x + 1; y < a.length; y++) addWeight(partner, pairKey(a[x], a[y]), w)
      }
      for (let x = 0; x < b.length; x++) {
        for (let y = x + 1; y < b.length; y++) addWeight(partner, pairKey(b[x], b[y]), w)
      }
      for (const pa of a) for (const pb of b) addWeight(opponent, pairKey(pa, pb), w)
    }
  })
  return { partner, opponent }
}

function playerHistory(players: Player[], rounds: Round[]) {
  const stats = new Map<string, { games: number; lastPlayed: number; rests: number }>()
  players.forEach((p) => stats.set(p.id, { games: 0, lastPlayed: -1, rests: 0 }))
  rounds.forEach((round, index) => {
    const playing = new Set<string>()
    round.matches.forEach((m) => {
      m.teamA.forEach((id) => playing.add(id))
      m.teamB.forEach((id) => playing.add(id))
    })
    players.forEach((p) => {
      const s = stats.get(p.id)!
      if (playing.has(p.id)) {
        s.games += 1
        s.lastPlayed = index
      } else {
        s.rests += 1
      }
    })
  })
  return stats
}

interface Candidate {
  order: string[]
  cost: number
}

/**
 * 한 라운드를 생성한다.
 * - 경기 수(휴식 수)가 적은 선수를 먼저 배정해 균형을 맞춘다.
 * - 이전 라운드와 같은 파트너/상대 조합이 반복되면 비용을 크게 준다.
 */
export function generateRound(
  players: Player[],
  settings: Settings,
  previousRounds: Round[],
): Round | null {
  const per = playersPerCourt(settings)
  const courtCount = effectiveCourts(players.length, settings)
  if (courtCount < 1) return null

  const playingCount = courtCount * per
  const history = playerHistory(players, previousRounds)
  const { partner, opponent } = buildHistory(previousRounds, previousRounds.length)

  const rosterIndex = new Map(players.map((p, i) => [p.id, i]))
  const ranked = players
    .map((p) => ({ p, s: history.get(p.id)!, r: Math.random() }))
    .sort((x, y) => {
      if (x.s.games !== y.s.games) return x.s.games - y.s.games
      if (x.s.lastPlayed !== y.s.lastPlayed) return x.s.lastPlayed - y.s.lastPlayed
      return x.r - y.r
    })

  const playing = ranked.slice(0, playingCount).map((x) => x.p.id)
  const resting = ranked
    .slice(playingCount)
    .map((x) => x.p.id)
    .sort((a, b) => (rosterIndex.get(a) ?? 0) - (rosterIndex.get(b) ?? 0))

  const partnerCost = (team: string[]) => {
    let sum = 0
    for (let i = 0; i < team.length; i++) {
      for (let j = i + 1; j < team.length; j++) {
        sum += (partner.get(pairKey(team[i], team[j])) ?? 0) * 46
      }
    }
    return sum
  }
  const opponentCost = (a: string[], b: string[]) => {
    let sum = 0
    for (const pa of a) for (const pb of b) sum += (opponent.get(pairKey(pa, pb)) ?? 0) * 11
    return sum
  }

  const evaluate = (order: string[]) => {
    let cost = 0
    for (let c = 0; c < courtCount; c++) {
      const court = order.slice(c * per, (c + 1) * per)
      const half = per / 2
      cost += partnerCost(court.slice(0, half))
      cost += partnerCost(court.slice(half))
      cost += opponentCost(court.slice(0, half), court.slice(half))
    }
    return cost
  }

  let best: Candidate | null = null
  const iterations = Math.max(600, 90 * playingCount)
  for (let i = 0; i < iterations; i++) {
    const order = shuffle(playing)
    // 코트 안에서 팀 나누는 방식도 무작위로 섞는다(앞 절반 vs 뒤 절반).
    const courtShuffled: string[] = []
    for (let c = 0; c < courtCount; c++) {
      const court = shuffle(order.slice(c * per, (c + 1) * per))
      courtShuffled.push(...court)
    }
    const cost = evaluate(courtShuffled)
    if (!best || cost < best.cost) best = { order: courtShuffled, cost }
    if (cost === 0) break
  }

  const order = best ? best.order : playing
  const matches = []
  for (let c = 0; c < courtCount; c++) {
    const court = order.slice(c * per, (c + 1) * per)
    const half = per / 2
    matches.push({
      id: uid(),
      court: c + 1,
      teamA: court.slice(0, half),
      teamB: court.slice(half),
      scoreA: 0,
      scoreB: 0,
      done: false,
    })
  }

  return { id: uid(), matches, resting }
}

export function generateSchedule(
  players: Player[],
  settings: Settings,
  rounds: number,
  previousRounds: Round[] = [],
): Round[] {
  const result: Round[] = []
  const history = previousRounds.slice()
  for (let i = 0; i < rounds; i++) {
    const round = generateRound(players, settings, history)
    if (!round) break
    result.push(round)
    history.push(round)
  }
  return result
}

export function isRoundComplete(round: Round): boolean {
  return round.matches.length > 0 && round.matches.every((m) => m.done)
}

/** 라운드 안에서 두 선수의 자리를 맞바꾼다(코트/팀/휴식 포함). */
export function swapPlayers(round: Round, a: string, b: string): Round {
  const next: Round = {
    ...round,
    matches: round.matches.map((m) => ({ ...m, teamA: [...m.teamA], teamB: [...m.teamB] })),
    resting: [...round.resting],
  }
  const locations: Array<{ list: string[]; index: number }> = []
  for (const m of next.matches) {
    m.teamA.forEach((id, i) => id === a && locations.push({ list: m.teamA, index: i }))
    m.teamB.forEach((id, i) => id === a && locations.push({ list: m.teamB, index: i }))
  }
  next.resting.forEach((id, i) => id === a && locations.push({ list: next.resting, index: i }))
  const target: Array<{ list: string[]; index: number }> = []
  for (const m of next.matches) {
    m.teamA.forEach((id, i) => id === b && target.push({ list: m.teamA, index: i }))
    m.teamB.forEach((id, i) => id === b && target.push({ list: m.teamB, index: i }))
  }
  next.resting.forEach((id, i) => id === b && target.push({ list: next.resting, index: i }))
  if (locations.length !== 1 || target.length !== 1) return round
  locations[0].list[locations[0].index] = b
  target[0].list[target[0].index] = a
  return next
}
