import { useState } from 'react'
import type { Round, SavedState } from '../types'
import { isRoundComplete } from '../logic/schedule'
import RoundTabs from '../components/RoundTabs'

interface Props {
  state: SavedState
  currentRound: Round | undefined
  onSelectRound: (index: number) => void
  onSwap: (roundIndex: number, a: string, b: string) => void
  onRegenerateRound: (index: number) => void
  onAddRound: () => void
  onCopyLineup: () => void
  onGoSetup: () => void
}

export default function ScheduleScreen({
  state,
  currentRound,
  onSelectRound,
  onSwap,
  onRegenerateRound,
  onAddRound,
  onCopyLineup,
  onGoSetup,
}: Props) {
  const [swapMode, setSwapMode] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)

  const { rounds, players, currentRound: index } = state
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '?'

  if (!currentRound || rounds.length === 0) {
    return (
      <div className="screen">
        <div className="empty">
          <span className="empty-emoji" aria-hidden>
            🏓
          </span>
          <h2>아직 대진표가 없어요</h2>
          <p>참가자를 등록하고 대진표를 만들면 라운드별 코트 매칭을 자동으로 짜 드려요.</p>
          <button type="button" className="btn btn-primary" onClick={onGoSetup}>
            참가자 등록하러 가기
          </button>
        </div>
      </div>
    )
  }

  const complete = isRoundComplete(currentRound)
  const canSwap = !currentRound.matches.some((m) => m.done || m.scoreA > 0 || m.scoreB > 0)
  const swapping = swapMode && canSwap
  const restingCount = currentRound.resting.length

  const tapPlayer = (id: string) => {
    if (!swapping) return
    if (!selected) {
      setSelected(id)
      return
    }
    if (selected === id) {
      setSelected(null)
      return
    }
    onSwap(index, selected, id)
    setSelected(null)
  }

  const toggleSwap = () => {
    setSwapMode((on) => !on)
    setSelected(null)
  }

  const playerChip = (id: string) => (
    <button
      key={id}
      type="button"
      className={`player-chip ${swapping ? 'tappable' : ''} ${selected === id ? 'selected' : ''}`}
      onClick={() => tapPlayer(id)}
      disabled={!swapping}
      aria-label={swapping ? `${nameOf(id)} 선택` : nameOf(id)}
    >
      {nameOf(id)}
    </button>
  )

  return (
    <div className="screen stack">
      <RoundTabs rounds={rounds} current={index} onSelect={(next) => { setSwapMode(false); setSelected(null); onSelectRound(next) }} />

      <div className="round-head">
        <div className="round-title">
          <h2>{index + 1}라운드</h2>
          {complete ? <span className="pill win">완료</span> : <span className="pill">진행 중</span>}
        </div>
        <button type="button" className={`btn btn-mini ${swapping ? 'btn-primary' : 'btn-ghost'}`} onClick={toggleSwap} disabled={!canSwap}>
          {swapping ? '완료' : '↔ 자리 바꾸기'}
        </button>
      </div>

      {swapping && (
        <div className="swap-hint">
          {selected ? `${nameOf(selected)} 선택됨 — 바꿀 상대를 탭하세요` : '자리를 바꿀 두 선수를 차례로 탭하세요'}
        </div>
      )}

      <div className="stack-sm">
        {currentRound.matches.map((m) => {
          const allDone = m.done
          return (
            <article key={m.id} className={`court-card ${allDone ? 'done' : ''}`}>
              <header className="court-head">
                <span className="court-no">{m.court}코트</span>
                {allDone && (
                  <span className={`pill ${m.scoreA >= m.scoreB ? 'win' : 'lose'}`}>
                    {m.scoreA} : {m.scoreB}
                  </span>
                )}
              </header>
              <div className="teams">
                <div className="team">{m.teamA.map(playerChip)}</div>
                <span className="vs">vs</span>
                <div className="team">{m.teamB.map(playerChip)}</div>
              </div>
            </article>
          )
        })}
      </div>

      <article className="rest-card">
        <span className="rest-label">⏸ 휴식</span>
        {restingCount > 0 ? (
          <div className="team rest-team">{currentRound.resting.map(playerChip)}</div>
        ) : (
          <span className="rest-none">전원 경기</span>
        )}
      </article>

      <div className="row">
        <button type="button" className="btn btn-primary grow" onClick={onCopyLineup}>
          📋 대진표 복사
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onRegenerateRound(index)}>
          🔀 다시 짜기
        </button>
      </div>

      {index === rounds.length - 1 && (
        <button type="button" className="btn btn-outline" onClick={onAddRound}>
          + 다음 라운드 추가
        </button>
      )}
      {index < rounds.length - 1 && (
        <button type="button" className="btn btn-outline" onClick={() => onSelectRound(index + 1)}>
          {index + 2}라운드 보기 →
        </button>
      )}
    </div>
  )
}
