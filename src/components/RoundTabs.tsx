import type { Round } from '../types'
import { isRoundComplete } from '../logic/schedule'

interface Props {
  rounds: Round[]
  current: number
  onSelect: (index: number) => void
}

export default function RoundTabs({ rounds, current, onSelect }: Props) {
  return (
    <div className="round-tabs" role="tablist" aria-label="라운드 선택">
      {rounds.map((round, index) => (
        <button
          key={round.id}
          type="button"
          role="tab"
          aria-selected={index === current}
          className={`round-tab ${index === current ? 'active' : ''} ${isRoundComplete(round) ? 'complete' : ''}`}
          onClick={() => onSelect(index)}
        >
          {index + 1}
          <span className="round-tab-dot" aria-hidden />
        </button>
      ))}
    </div>
  )
}
