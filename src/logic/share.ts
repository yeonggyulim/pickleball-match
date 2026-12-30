import type { Player, Round, Settings } from '../types'
import { computeStats } from './stats'
import { Clipboard } from '@apps-in-toss/web-framework'

const MODE_LABEL: Record<Settings['mode'], string> = {
  doubles: '복식',
  singles: '단식',
}

function names(ids: string[], map: Map<string, string>): string {
  return ids.map((id) => map.get(id) ?? '?').join(' · ')
}

export function formatDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00')
  if (Number.isNaN(d.getTime())) return iso
  const days = ['일', '월', '화', '수', '목', '금', '토']
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`
}

export function buildLineupText(
  title: string,
  date: string,
  players: Player[],
  settings: Settings,
  round: Round,
  roundIndex: number,
): string {
  const map = new Map(players.map((p) => [p.id, p.name]))
  const lines: string[] = []
  lines.push(`🏓 ${title} · ${formatDate(date)}`)
  lines.push('')
  lines.push(`[${roundIndex + 1}라운드]`)
  for (const m of round.matches) {
    lines.push(`${m.court}코트  ${names(m.teamA, map)}  vs  ${names(m.teamB, map)}`)
  }
  if (round.resting.length > 0) {
    lines.push(`⏸ 휴식  ${names(round.resting, map)}`)
  }
  lines.push('')
  lines.push(`목표 ${settings.targetScore}점 · ${MODE_LABEL[settings.mode]}`)
  return lines.join('\n')
}

export function buildResultText(
  title: string,
  date: string,
  players: Player[],
  settings: Settings,
  rounds: Round[],
): string {
  const map = new Map(players.map((p) => [p.id, p.name]))
  const lines: string[] = []
  lines.push(`🏓 ${title} 결과 · ${formatDate(date)}`)
  const played = rounds
    .map((round, index) => ({ round, index }))
    .filter(({ round }) => round.matches.some((m) => m.done))
  if (played.length === 0) {
    return lines.join('\n') + '\n\n아직 완료된 경기가 없어요.'
  }
  for (const { round, index } of played) {
    lines.push('')
    lines.push(`[${index + 1}라운드]`)
    for (const m of round.matches) {
      if (!m.done) continue
      const winner = m.scoreA === m.scoreB ? '무승부' : m.scoreA > m.scoreB ? names(m.teamA, map) : names(m.teamB, map)
      lines.push(`${m.court}코트  ${names(m.teamA, map)} ${m.scoreA} : ${m.scoreB} ${names(m.teamB, map)}`)
      if (m.scoreA !== m.scoreB) lines.push(`   → 승 ${winner}`)
    }
  }
  const stats = computeStats(players, rounds)
  const ranked = stats.slice().sort((a, b) => {
    if (b.winRate !== a.winRate) return b.winRate - a.winRate
    if (b.diff !== a.diff) return b.diff - a.diff
    return b.wins - a.wins
  })
  lines.push('')
  lines.push('📊 순위')
  ranked.forEach((s, i) => {
    const rate = s.games > 0 ? `${Math.round(s.winRate * 100)}%` : '-'
    const diff = s.diff > 0 ? `+${s.diff}` : `${s.diff}`
    lines.push(`${i + 1}. ${s.player.name}  ${s.wins}승 ${s.losses}패 (${rate}) 득실 ${diff}`)
  })
  lines.push('')
  lines.push(`목표 ${settings.targetScore}점 · ${MODE_LABEL[settings.mode]}`)
  return lines.join('\n')
}

export async function copyText(text: string): Promise<boolean> {
  if (window.location.hostname.endsWith('.tossmini.com')) {
    try { await Clipboard.setText(text); return true } catch { return false }
  }
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    area.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}
