import { useEffect, useRef, useState } from 'react'
import type { SavedState, Settings, Tab } from './types'
import { generateSchedule, swapPlayers } from './logic/schedule'
import { buildLineupText, buildResultText, copyText, formatDate } from './logic/share'
import SetupScreen from './screens/SetupScreen'
import ScheduleScreen from './screens/ScheduleScreen'
import ScoreScreen from './screens/ScoreScreen'
import RankScreen from './screens/RankScreen'
import './styles.css'

const STORAGE_KEY = 'haruhankan-pickleball-match-v1'

export const DEFAULT_SETTINGS: Settings = { courts: 2, mode: 'doubles', targetScore: 11 }

const todayISO = () => {
  const d = new Date()
  const offset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - offset).toISOString().slice(0, 10)
}

function freshState(): SavedState {
  return {
    version: 1,
    title: '피클볼 모임',
    date: todayISO(),
    players: [],
    settings: { ...DEFAULT_SETTINGS },
    rounds: [],
    currentRound: 0,
  }
}

function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshState()
    const parsed = JSON.parse(raw) as Partial<SavedState>
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.players) || !Array.isArray(parsed.rounds)) {
      return freshState()
    }
    return {
      ...freshState(),
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    } as SavedState
  } catch {
    return freshState()
  }
}

const NAV: Array<{ tab: Tab; icon: string; label: string }> = [
  { tab: 'schedule', icon: '📋', label: '대진표' },
  { tab: 'score', icon: '🎯', label: '스코어' },
  { tab: 'rank', icon: '🏆', label: '순위' },
  { tab: 'setup', icon: '⚙️', label: '설정' },
]

export default function App() {
  const [state, setState] = useState<SavedState>(loadState)
  const [tab, setTab] = useState<Tab>(() => (state.rounds.length > 0 ? 'schedule' : 'setup'))
  const [toast, setToast] = useState<string | null>(null)
  const [copyFallback, setCopyFallback] = useState<string | null>(null)
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // 저장 공간이 가득 찬 경우 무시 — 앱은 계속 동작한다.
    }
  }, [state])

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
  }, [])

  const showToast = (message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2400)
  }

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyText(text)
    setCopyFallback(ok ? null : text)
    showToast(ok ? `${label} 복사 완료! 카톡에 붙여넣으세요` : '복사할 내용을 아래에 표시했어요')
  }

  const setPlayers = (players: SavedState['players']) => {
    if (state.rounds.length > 0) {
      const ok = window.confirm('참가자 명단을 바꾸면 지금까지 만든 대진표와 기록이 초기화됩니다.\n계속할까요?')
      if (!ok) return
      setState((s) => ({ ...s, players, rounds: [], currentRound: 0 }))
      setTab('setup')
      return
    }
    setState((s) => ({ ...s, players }))
  }

  const setSettings = (settings: Settings) => {
    if (state.settings.courts === settings.courts && state.settings.mode === settings.mode && state.settings.targetScore === settings.targetScore) return
    if (state.rounds.length > 0) {
      if (!window.confirm('경기 설정을 바꾸면 기존 대진표와 점수가 초기화됩니다. 계속할까요?')) return
      setState((s) => ({ ...s, settings, rounds: [], currentRound: 0 }))
      return
    }
    setState((s) => ({ ...s, settings }))
  }

  const startSchedule = (roundCount: number) => {
    if (state.rounds.length > 0) {
      const ok = window.confirm('기존 대진표와 기록을 지우고 새로 만들까요?')
      if (!ok) return
    }
    const rounds = generateSchedule(state.players, state.settings, roundCount)
    if (rounds.length === 0) {
      window.alert(`참가자가 부족해요. ${state.settings.mode === 'doubles' ? '복식은 4명' : '단식은 2명'} 이상 필요합니다.`)
      return
    }
    setState((s) => ({ ...s, rounds, currentRound: 0 }))
    setTab('schedule')
    showToast(`${rounds.length}라운드 대진표를 만들었어요`)
  }

  const addRound = () => {
    const [round] = generateSchedule(state.players, state.settings, 1, state.rounds)
    if (!round) {
      window.alert('참가자가 부족해 라운드를 추가할 수 없어요.')
      return
    }
    setState((s) => ({ ...s, rounds: [...s.rounds, round], currentRound: s.rounds.length }))
    showToast(`${state.rounds.length + 1}라운드를 추가했어요`)
  }

  const regenerateRound = (index: number) => {
    const round = state.rounds[index]
    if (!round) return
    if (round.matches.some((m) => m.done || m.scoreA > 0 || m.scoreB > 0)) {
      const ok = window.confirm('이 라운드의 입력된 점수가 지워집니다. 다시 짤까요?')
      if (!ok) return
    }
    const [next] = generateSchedule(state.players, state.settings, 1, state.rounds.slice(0, index))
    if (!next) {
      window.alert('참가자가 부족해 다시 짤 수 없어요.')
      return
    }
    setState((s) => ({ ...s, rounds: s.rounds.map((r, i) => (i === index ? next : r)) }))
    showToast('이 라운드를 다시 짰어요')
  }

  const handleSwap = (roundIndex: number, a: string, b: string) => {
    const round = state.rounds[roundIndex]
    if (!round || round.matches.some((m) => m.done || m.scoreA > 0 || m.scoreB > 0)) {
      showToast('점수를 입력한 라운드는 자리를 바꿀 수 없어요')
      return
    }
    setState((s) => ({
      ...s,
      rounds: s.rounds.map((r, i) => (i === roundIndex ? swapPlayers(r, a, b) : r)),
    }))
  }

  const changeScore = (roundIndex: number, matchId: string, side: 'A' | 'B', delta: number) => {
    setState((s) => ({
      ...s,
      rounds: s.rounds.map((round, ri) => {
        if (ri !== roundIndex) return round
        return {
          ...round,
          matches: round.matches.map((m) => {
            if (m.id !== matchId || m.done) return m
            const key = side === 'A' ? 'scoreA' : 'scoreB'
            const value = Math.min(99, Math.max(0, m[key] + delta))
            return { ...m, [key]: value }
          }),
        }
      }),
    }))
  }

  const setMatchDone = (roundIndex: number, matchId: string, done: boolean) => {
    setState((s) => ({
      ...s,
      rounds: s.rounds.map((round, ri) => {
        if (ri !== roundIndex) return round
        return {
          ...round,
          matches: round.matches.map((m) => {
            if (m.id !== matchId) return m
            if (done && m.scoreA === m.scoreB) return m
            return { ...m, done }
          }),
        }
      }),
    }))
  }

  const resetMeetup = () => {
    const ok = window.confirm('대진표와 모든 경기 기록을 지우고 새 모임을 시작합니다.\n참가자 명단과 설정은 유지돼요.')
    if (!ok) return
    setState((s) => ({ ...s, rounds: [], currentRound: 0, date: todayISO() }))
    setTab('setup')
    showToast('새 모임을 시작할 준비가 됐어요')
  }

  const selectRound = (index: number) => {
    setState((s) => ({ ...s, currentRound: Math.max(0, Math.min(s.rounds.length - 1, index)) }))
  }

  const currentRound = state.rounds[Math.min(state.currentRound, Math.max(0, state.rounds.length - 1))]

  const copyLineup = () => {
    if (!currentRound) return
    void handleCopy(
      buildLineupText(state.title.trim() || '피클볼 모임', state.date, state.players, state.settings, currentRound, state.currentRound),
      '대진표',
    )
  }

  const copyResult = () => {
    void handleCopy(
      buildResultText(state.title.trim() || '피클볼 모임', state.date, state.players, state.settings, state.rounds),
      '결과·순위',
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-emoji" aria-hidden>
            🏓
          </span>
          <div className="brand-text">
            <h1>{state.title || '피클볼 대진표'}</h1>
            <p>
              {formatDate(state.date)} · {state.settings.mode === 'doubles' ? '복식' : '단식'} · 코트{' '}
              {state.settings.courts}
            </p>
          </div>
        </div>
        <span className="count-pill">{state.players.length}명</span>
      </header>

      <main className="main">
        {tab === 'setup' && (
          <SetupScreen
            state={state}
            onChangeTitle={(title) => setState((s) => ({ ...s, title }))}
            onChangePlayers={setPlayers}
            onChangeSettings={setSettings}
            onStart={startSchedule}
          />
        )}

        {tab === 'schedule' && (
          <ScheduleScreen
            state={state}
            currentRound={currentRound}
            onSelectRound={selectRound}
            onSwap={handleSwap}
            onRegenerateRound={regenerateRound}
            onAddRound={addRound}
            onCopyLineup={copyLineup}
            onGoSetup={() => setTab('setup')}
          />
        )}

        {tab === 'score' && (
          <ScoreScreen
            state={state}
            currentRound={currentRound}
            onSelectRound={selectRound}
            onChangeScore={changeScore}
            onSetDone={setMatchDone}
            onAddRound={addRound}
            onCopyResult={copyResult}
            onGoSetup={() => setTab('setup')}
          />
        )}

        {tab === 'rank' && (
          <RankScreen state={state} onCopyResult={copyResult} onReset={resetMeetup} onGoSetup={() => setTab('setup')} />
        )}
        {copyFallback && (
          <section className="copy-panel" aria-label="복사할 내용">
            <h2>복사할 내용</h2>
            <textarea className="textarea" readOnly rows={8} value={copyFallback} aria-label="결과 또는 대진표 텍스트" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn btn-outline" onClick={() => setCopyFallback(null)}>닫기</button>
          </section>
        )}
      </main>

      <nav className="nav" aria-label="주요 화면">
        {NAV.map((item) => (
          <button
            key={item.tab}
            type="button"
            className={`nav-btn ${tab === item.tab ? 'active' : ''}`}
            onClick={() => setTab(item.tab)}
            aria-current={tab === item.tab ? 'page' : undefined}
          >
            <span className="nav-icon" aria-hidden>
              {item.icon}
            </span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
