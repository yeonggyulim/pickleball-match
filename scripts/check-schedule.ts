import { generateSchedule, swapPlayers, isRoundComplete } from '../src/logic/schedule'
import type { Player, Round, Settings } from '../src/types'

let failures = 0
const check = (label: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`)
  if (!ok) failures++
}

const makePlayers = (n: number): Player[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `선수${i + 1}` }))

const doubles: Settings = { courts: 2, mode: 'doubles', targetScore: 11 }

function analyse(players: Player[], rounds: Round[]) {
  const games = new Map<string, number>(players.map((p) => [p.id, 0]))
  const rests = new Map<string, number>(players.map((p) => [p.id, 0]))
  const partner = new Map<string, number>()
  const opponent = new Map<string, number>()
  const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)
  rounds.forEach((r) => {
    const playing = new Set<string>()
    r.matches.forEach((m) => {
      m.teamA.forEach((id) => playing.add(id))
      m.teamB.forEach((id) => playing.add(id))
      for (let i = 0; i < m.teamA.length; i++)
        for (let j = i + 1; j < m.teamA.length; j++)
          partner.set(key(m.teamA[i], m.teamA[j]), (partner.get(key(m.teamA[i], m.teamA[j])) ?? 0) + 1)
      for (let i = 0; i < m.teamB.length; i++)
        for (let j = i + 1; j < m.teamB.length; j++)
          partner.set(key(m.teamB[i], m.teamB[j]), (partner.get(key(m.teamB[i], m.teamB[j])) ?? 0) + 1)
      for (const a of m.teamA)
        for (const b of m.teamB) opponent.set(key(a, b), (opponent.get(key(a, b)) ?? 0) + 1)
    })
    players.forEach((p) => {
      if (playing.has(p.id)) games.set(p.id, (games.get(p.id) ?? 0) + 1)
      else rests.set(p.id, (rests.get(p.id) ?? 0) + 1)
    })
  })
  const g = [...games.values()]
  const r = [...rests.values()]
  return {
    gamesMin: Math.min(...g),
    gamesMax: Math.max(...g),
    restMax: Math.max(...r),
    restMin: Math.min(...r),
    partnerMax: partner.size ? Math.max(...partner.values()) : 0,
    opponentMax: opponent.size ? Math.max(...opponent.values()) : 0,
    partnerPairs: partner.size,
    opponentPairs: opponent.size,
  }
}

// 1) 8명 · 2코트 · 복식 5라운드: 전원 매 라운드 경기, 파트너 반복 최소
{
  const players = makePlayers(8)
  const rounds = generateSchedule(players, doubles, 5)
  const a = analyse(players, rounds)
  check('8명/복식/2코트: 5라운드 생성', rounds.length === 5)
  check('8명: 전원 매 라운드 경기 (휴식 0)', a.gamesMin === 5 && a.restMax === 0, JSON.stringify(a))
  check('8명: 파트너 최대 반복 ≤ 2', a.partnerMax <= 2, `max=${a.partnerMax}, pairs=${a.partnerPairs}`)
  check('8명: 상대 최대 반복 ≤ 2', a.opponentMax <= 2, `max=${a.opponentMax}`)
}

// 2) 9명 · 2코트 · 복식 9라운드: 휴식 균등(각 1회)
{
  const players = makePlayers(9)
  const rounds = generateSchedule(players, doubles, 9)
  const a = analyse(players, rounds)
  check('9명: 9라운드에서 휴식 횟수 0~1 (균등)', a.restMax <= 1, JSON.stringify(a))
  check('9명: 경기 횟수 8~9', a.gamesMin >= 8 && a.gamesMax <= 9, `${a.gamesMin}~${a.gamesMax}`)
}

// 3) 11명 · 2코트 · 복식 10라운드: 경기 횟수 차이 ≤ 2
{
  const players = makePlayers(11)
  const rounds = generateSchedule(players, doubles, 10)
  const a = analyse(players, rounds)
  check('11명: 경기 횟수 차이 ≤ 2', a.gamesMax - a.gamesMin <= 2, `${a.gamesMin}~${a.gamesMax}`)
  check('11명: 파트너 최대 반복 ≤ 3', a.partnerMax <= 3, `max=${a.partnerMax}`)
}

// 4) 단식: 8명 · 4코트 · 7라운드 → 매 라운드 8명 전원, 상대 반복 최소
{
  const players = makePlayers(8)
  const settings: Settings = { courts: 5, mode: 'singles', targetScore: 15 }
  const rounds = generateSchedule(players, settings, 7)
  const a = analyse(players, rounds)
  check('단식: 코트 수 초과 요청 시 인원에 맞게 축소', rounds[0].matches.length === 4, `courts=${rounds[0].matches.length}`)
  check('단식 8명: 매 라운드 전원 경기', a.gamesMin === 7 && a.restMax === 0, JSON.stringify(a))
  check('단식: 같은 상대 최대 2회', a.opponentMax <= 2, `max=${a.opponentMax}`)
}

// 5) 인원 부족
{
  const players = makePlayers(3)
  const rounds = generateSchedule(players, doubles, 3)
  check('3명/복식: 대진표 생성 안 됨(경고)', rounds.length === 0)
}

// 6) 자리 바꾸기: 휴식 선수와 코트 선수 교체
{
  const players = makePlayers(9)
  const rounds = generateSchedule(players, doubles, 1)
  const round = rounds[0]
  const resting = round.resting[0]
  const inCourt = round.matches[0].teamA[0]
  const swapped = swapPlayers(round, resting, inCourt)
  check('자리 바꾸기: 휴식 선수가 코트로', swapped.matches[0].teamA.includes(resting))
  check('자리 바꾸기: 코트 선수가 휴식으로', swapped.resting.includes(inCourt))
  check('자리 바꾸기: 선수 수 보존', swapped.resting.length === round.resting.length)
}

// 7) 미완료 라운드는 완료가 아니다
{
  const players = makePlayers(8)
  const rounds = generateSchedule(players, doubles, 1)
  check('새 라운드는 미완료 상태', !isRoundComplete(rounds[0]))
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
