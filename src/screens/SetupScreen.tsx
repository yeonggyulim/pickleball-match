import { useMemo, useState } from 'react'
import type { Player, SavedState, Settings } from '../types'
import { parseRoster, SAMPLE_NAMES } from '../logic/roster'
import { effectiveCourts, playersPerCourt } from '../logic/schedule'

interface Props {
  state: SavedState
  onChangeTitle: (title: string) => void
  onChangePlayers: (players: Player[]) => void
  onChangeSettings: (settings: Settings) => void
  onStart: (rounds: number) => void
}

const newPlayer = (name: string): Player => ({
  id: Math.random().toString(36).slice(2, 9),
  name,
})

export default function SetupScreen({ state, onChangeTitle, onChangePlayers, onChangeSettings, onStart }: Props) {
  const [rosterText, setRosterText] = useState('')
  const [singleName, setSingleName] = useState('')
  const [roundCount, setRoundCount] = useState(5)

  const { players, settings } = state
  const perCourt = playersPerCourt(settings)
  const courts = effectiveCourts(players.length, settings)
  const playing = courts * perCourt
  const resting = Math.max(0, players.length - playing)

  const canStart = players.length >= perCourt

  const parsedPreview = useMemo(() => {
    if (!rosterText.trim()) return 0
    return parseRoster(rosterText).length
  }, [rosterText])

  const addFromText = () => {
    const names = parseRoster(rosterText)
    if (names.length === 0) return
    const existing = new Set(players.map((p) => p.name))
    const fresh = names.filter((name) => !existing.has(name))
    if (fresh.length === 0) {
      setRosterText('')
      return
    }
    onChangePlayers([...players, ...fresh.map(newPlayer)])
    setRosterText('')
  }

  const addSingle = () => {
    const name = singleName.trim()
    if (!name) return
    if (players.some((p) => p.name === name)) {
      setSingleName('')
      return
    }
    onChangePlayers([...players, newPlayer(name)])
    setSingleName('')
  }

  const removePlayer = (id: string) => {
    onChangePlayers(players.filter((p) => p.id !== id))
  }

  const fillSample = () => {
    const existing = new Set(players.map((p) => p.name))
    const fresh = SAMPLE_NAMES.filter((name) => !existing.has(name))
    if (fresh.length === 0) return
    onChangePlayers([...players, ...fresh.map(newPlayer)])
  }

  const clearAll = () => {
    if (players.length === 0) return
    if (!window.confirm('참가자 명단을 모두 지울까요?')) return
    onChangePlayers([])
  }

  return (
    <div className="screen stack">
      <section className="card">
        <div className="card-head">
          <h2>참가자</h2>
          <span className="badge">{players.length}명</span>
        </div>

        <textarea
          className="textarea"
          rows={3}
          value={rosterText}
          onChange={(e) => setRosterText(e.target.value)}
          placeholder={'카톡 참가자 명단을 그대로 붙여넣으세요.\n예) 김철수, 이영희, 박민수\n최지우 홍길동'}
          aria-label="참가자 명단 붙여넣기"
        />
        <div className="row">
          <button type="button" className="btn btn-primary grow" onClick={addFromText} disabled={parsedPreview === 0}>
            명단 추가{parsedPreview > 0 ? ` (${parsedPreview}명)` : ''}
          </button>
          <button type="button" className="btn btn-ghost" onClick={fillSample}>
            샘플 8명
          </button>
        </div>

        {players.length > 0 ? (
          <div className="chips">
            {players.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                onClick={() => removePlayer(p.id)}
                aria-label={`${p.name} 삭제`}
              >
                {p.name}
                <span className="chip-x" aria-hidden>
                  ×
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="hint">이름을 붙여넣거나 직접 추가하세요. 이름을 누르면 삭제됩니다.</p>
        )}

        <div className="row">
          <input
            className="input grow"
            value={singleName}
            onChange={(e) => setSingleName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addSingle()
            }}
            placeholder="이름 직접 추가"
            aria-label="참가자 이름"
            enterKeyHint="done"
          />
          <button type="button" className="btn btn-ghost" onClick={addSingle} disabled={!singleName.trim()}>
            추가
          </button>
        </div>

        {players.length > 0 && (
          <button type="button" className="link-btn" onClick={clearAll}>
            전체 삭제
          </button>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>모임 설정</h2>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="meetup-title">
            모임 이름
          </label>
          <input
            id="meetup-title"
            className="input"
            value={state.title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="예) 수요일 저녁 피클볼"
            maxLength={30}
          />
        </div>

        <div className="field">
          <span className="field-label">코트 수</span>
          <div className="seg" role="group" aria-label="코트 수">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className={`seg-btn ${settings.courts === n ? 'active' : ''}`}
                onClick={() => onChangeSettings({ ...settings, courts: n })}
                aria-pressed={settings.courts === n}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">경기 방식</span>
          <div className="seg" role="group" aria-label="경기 방식">
            <button
              type="button"
              className={`seg-btn ${settings.mode === 'doubles' ? 'active' : ''}`}
              onClick={() => onChangeSettings({ ...settings, mode: 'doubles' })}
              aria-pressed={settings.mode === 'doubles'}
            >
              복식 (2:2)
            </button>
            <button
              type="button"
              className={`seg-btn ${settings.mode === 'singles' ? 'active' : ''}`}
              onClick={() => onChangeSettings({ ...settings, mode: 'singles' })}
              aria-pressed={settings.mode === 'singles'}
            >
              단식 (1:1)
            </button>
          </div>
        </div>

        <div className="field">
          <span className="field-label">목표 점수</span>
          <div className="seg" role="group" aria-label="목표 점수">
            {[11, 15].map((score) => (
              <button
                key={score}
                type="button"
                className={`seg-btn ${settings.targetScore === score ? 'active' : ''}`}
                onClick={() => onChangeSettings({ ...settings, targetScore: score as 11 | 15 })}
                aria-pressed={settings.targetScore === score}
              >
                {score}점
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">라운드 수</span>
          <div className="stepper">
            <button
              type="button"
              className="stepper-btn"
              onClick={() => setRoundCount((n) => Math.max(1, n - 1))}
              aria-label="라운드 줄이기"
            >
              −
            </button>
            <span className="stepper-value">{roundCount}라운드</span>
            <button
              type="button"
              className="stepper-btn"
              onClick={() => setRoundCount((n) => Math.min(12, n + 1))}
              aria-label="라운드 늘리기"
            >
              +
            </button>
          </div>
        </div>

        <p className="hint">
          {players.length === 0
            ? '참가자를 먼저 등록하세요.'
            : courts === 0
              ? `${settings.mode === 'doubles' ? '복식은 4명' : '단식은 2명'} 이상 필요해요.`
              : `라운드마다 ${playing}명이 경기하고 ${resting}명이 휴식해요. (코트 ${courts}면 사용)`}
        </p>
      </section>

      <button type="button" className="btn btn-cta" onClick={() => onStart(roundCount)} disabled={!canStart}>
        🏓 대진표 만들기 · {roundCount}라운드
      </button>
      <p className="hint center">경기 기록은 이 기기에 자동 저장됩니다.</p>
    </div>
  )
}
