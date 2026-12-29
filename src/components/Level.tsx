import type { Level } from '../data/levels'

/** How difficult the question is, in words everybody knows from school. */
export const LevelTag = ({ level }: { level: Level }) => (
  <p className="lv">
    <b>
      레벨 {level.n} {level.name}
    </b>
    <span>
      대략 {level.school} 수준 ({level.cefr})
    </span>
  </p>
)

/** For a learner who finds the question too easy or has seen enough of it. */
export interface ToolActions {
  swap?: () => void
  harder?: () => void
  /** What just happened, such as "레벨 3으로 올렸어요". */
  note?: string
}
export function Tools({ swap, harder, note }: ToolActions) {
  if (!swap && !harder && !note) return null
  return (
    <div className="tools">
      {swap && (
        <button type="button" className="tool" onClick={swap}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 4v4h-4" />
          </svg>
          다른 문제로
        </button>
      )}
      {harder && (
        <button type="button" className="tool" onClick={harder}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 19h4v-4h4v-4h4V7h4M16 3.500 20 7l-3.500 4" />
          </svg>
          더 어렵게
        </button>
      )}
      {note && (
        <span className="sub" role="status">
          {note}
        </span>
      )}
    </div>
  )
}
