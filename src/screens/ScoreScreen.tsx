import type { Match, Round, SavedState } from '../types'
import { isRoundComplete } from '../logic/schedule'
import RoundTabs from '../components/RoundTabs'

interface Props {
  state: SavedState
  currentRound: Round | undefined
  onSelectRound: (index: number) => void
  onChangeScore: (roundIndex: number, matchId: string, side: 'A' | 'B', delta: number) => void
  onSetDone: (roundIndex: number, matchId: string, done: boolean) => void
  onAddRound: () => void
  onCopyResult: () => void
  onGoSetup: () => void
}

export default function ScoreScreen({
  state,
  currentRound,
  onSelectRound,
  onChangeScore,
  onSetDone,
  onAddRound,
  onCopyResult,
  onGoSetup,
}: Props) {
  const { rounds, players, settings, currentRound: index } = state
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '?'
  const teamName = (m: Match, side: 'A' | 'B') =>
    (side === 'A' ? m.teamA : m.teamB).map(nameOf).join(' · ')

  if (!currentRound || rounds.length === 0) {
    return (
      <div className="screen">
        <div className="empty">
          <span className="empty-emoji" aria-hidden>
            🎯
          </span>
          <h2>기록할 경기가 없어요</h2>
          <p>대진표를 먼저 만들면 코트별로 점수를 바로 입력할 수 있어요.</p>
          <button type="button" className="btn btn-primary" onClick={onGoSetup}>
            대진표 만들러 가기
          </button>
        </div>
      </div>
    )
  }

  const allDone = isRoundComplete(currentRound)
  const hasNext = index < rounds.length - 1
  const doneCount = currentRound.matches.filter((m) => m.done).length

  return (
    <div className="screen stack">
      <RoundTabs rounds={rounds} current={index} onSelect={onSelectRound} />

      <div className="round-head">
        <div className="round-title">
          <h2>{index + 1}라운드</h2>
          <span className="pill">
            {doneCount}/{currentRound.matches.length} 경기 완료
          </span>
        </div>
      </div>

      <div className="stack-sm">
        {currentRound.matches.map((m) => {
          const canComplete = m.scoreA !== m.scoreB && (m.scoreA > 0 || m.scoreB > 0)
          const winner = m.scoreA === m.scoreB ? null : m.scoreA > m.scoreB ? 'A' : 'B'
          return (
            <article key={m.id} className={`score-card ${m.done ? 'done' : ''}`}>
              <header className="court-head">
                <span className="court-no">{m.court}코트</span>
                {m.done ? (
                  <span className="pill win">경기 종료</span>
                ) : (
                  <span className="pill">목표 {settings.targetScore}점</span>
                )}
              </header>

              <div className="score-grid">
                <div className={`team-score ${winner === 'A' && m.done ? 'winner' : ''}`}>
                  <div className="team-name">{teamName(m, 'A')}</div>
                  <div className="score-line">
                    <span className="score">{m.scoreA}</span>
                    {!m.done && (
                      <button
                        type="button"
                        className="minus"
                        onClick={() => onChangeScore(index, m.id, 'A', -1)}
                        aria-label={`${teamName(m, 'A')} 1점 빼기`}
                        disabled={m.scoreA === 0}
                      >
                        −
                      </button>
                    )}
                  </div>
                  {!m.done && (
                    <button
                      type="button"
                      className="plus"
                      onClick={() => onChangeScore(index, m.id, 'A', 1)}
                      aria-label={`${teamName(m, 'A')} 1점 추가`}
                    >
                      +1
                    </button>
                  )}
                </div>

                <div className="score-sep" aria-hidden>
                  :
                </div>

                <div className={`team-score ${winner === 'B' && m.done ? 'winner' : ''}`}>
                  <div className="team-name">{teamName(m, 'B')}</div>
                  <div className="score-line">
                    <span className="score">{m.scoreB}</span>
                    {!m.done && (
                      <button
                        type="button"
                        className="minus"
                        onClick={() => onChangeScore(index, m.id, 'B', -1)}
                        aria-label={`${teamName(m, 'B')} 1점 빼기`}
                        disabled={m.scoreB === 0}
                      >
                        −
                      </button>
                    )}
                  </div>
                  {!m.done && (
                    <button
                      type="button"
                      className="plus"
                      onClick={() => onChangeScore(index, m.id, 'B', 1)}
                      aria-label={`${teamName(m, 'B')} 1점 추가`}
                    >
                      +1
                    </button>
                  )}
                </div>
              </div>

              {m.done ? (
                <div className="score-foot">
                  <span className="win-text">
                    🏅 승 {winner === 'A' ? teamName(m, 'A') : teamName(m, 'B')}
                  </span>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => onSetDone(index, m.id, false)}
                  >
                    점수 수정
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-complete"
                  onClick={() => onSetDone(index, m.id, true)}
                  disabled={!canComplete}
                >
                  {canComplete ? '경기 완료' : m.scoreA === m.scoreB ? '동점 — 점수를 더 입력하세요' : '점수를 입력하세요'}
                </button>
              )}
            </article>
          )
        })}
      </div>

      {allDone && (
        <div className="banner">
          <span>✅ {index + 1}라운드 완료!</span>
          {hasNext ? (
            <button type="button" className="btn btn-mini btn-primary" onClick={() => onSelectRound(index + 1)}>
              {index + 2}라운드 →
            </button>
          ) : (
            <button type="button" className="btn btn-mini btn-primary" onClick={onAddRound}>
              + 라운드 추가
            </button>
          )}
        </div>
      )}

      <div className="row">
        <button type="button" className="btn btn-outline grow" onClick={onCopyResult}>
          📊 결과·순위 복사
        </button>
      </div>
      <p className="hint center">점수 입력은 이 기기에 자동 저장됩니다.</p>
    </div>
  )
}
