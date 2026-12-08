import type { SavedState } from '../types'
import { computeStats, totalMatches } from '../logic/stats'

interface Props {
  state: SavedState
  onCopyResult: () => void
  onReset: () => void
  onGoSetup: () => void
}

const medal = (index: number) => ['🥇', '🥈', '🥉'][index] ?? `${index + 1}`

export default function RankScreen({ state, onCopyResult, onReset, onGoSetup }: Props) {
  const { players, rounds } = state
  const stats = computeStats(players, rounds)
  const matches = totalMatches(rounds)
  const playedRounds = rounds.filter((r) => r.matches.some((m) => m.done)).length

  if (players.length === 0) {
    return (
      <div className="screen">
        <div className="empty">
          <span className="empty-emoji" aria-hidden>
            🏆
          </span>
          <h2>순위표가 비어 있어요</h2>
          <p>참가자를 등록하고 경기를 기록하면 승률·득실차 순위가 자동으로 계산됩니다.</p>
          <button type="button" className="btn btn-primary" onClick={onGoSetup}>
            참가자 등록하러 가기
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="screen stack">
      <div className="stat-row">
        <div className="stat">
          <span className="stat-value">{playedRounds}</span>
          <span className="stat-label">진행 라운드</span>
        </div>
        <div className="stat">
          <span className="stat-value">{matches}</span>
          <span className="stat-label">완료 경기</span>
        </div>
        <div className="stat">
          <span className="stat-value">{players.length}</span>
          <span className="stat-label">참가자</span>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>개인 순위</h2>
          <span className="badge">승률 → 득실차</span>
        </div>

        <div className="table-wrap">
          <table className="rank-table">
            <thead>
              <tr>
                <th className="col-rank">순위</th>
                <th className="col-name">선수</th>
                <th>경기</th>
                <th>승</th>
                <th>패</th>
                <th>승률</th>
                <th>득실</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s, i) => (
                <tr key={s.player.id} className={i < 3 && s.games > 0 ? `top-${i + 1}` : ''}>
                  <td className="col-rank">
                    <span className="rank-medal">{s.games > 0 ? medal(i) : '-'}</span>
                  </td>
                  <td className="col-name">{s.player.name}</td>
                  <td>{s.games}</td>
                  <td className="num-win">{s.wins}</td>
                  <td className="num-loss">{s.losses}</td>
                  <td>{s.games > 0 ? `${Math.round(s.winRate * 100)}%` : '-'}</td>
                  <td className={s.diff > 0 ? 'num-plus' : s.diff < 0 ? 'num-minus' : ''}>
                    {s.diff > 0 ? `+${s.diff}` : s.diff}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {matches === 0 && <p className="hint center">경기를 완료하면 순위가 계산돼요.</p>}
      </section>

      <button type="button" className="btn btn-primary" onClick={onCopyResult} disabled={matches === 0}>
        📊 결과·순위 복사해서 카톡에 공유
      </button>

      <button type="button" className="link-btn danger" onClick={onReset}>
        새 모임 시작 (기록 초기화)
      </button>
    </div>
  )
}
