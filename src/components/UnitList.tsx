import type { Unit } from '../data/words'
import { unitStats } from '../lib/progress'
import { useProgress } from '../lib/store'
import { Ring } from './ui'

const Check = () => (
  <svg className="check-mark" viewBox="0 0 24 24" aria-hidden="true">
    <path d="m6 12.500 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** One line of a study list: progress ring with the number, title, and how much is done. */
export function Row({ href, no, title, sub, note, done, total, pct }: {
  href: string
  no: number
  title: string
  /** English preview */
  sub?: string
  note?: string
  done: number
  total: number
  pct: number
}) {
  return (
    <li>
      <a href={href}>
        <Ring value={pct} size={44} label={`${title} 진도`}>
          {done === total ? <Check /> : no}
        </Ring>
        <span className="name">
          {title}
          {sub && (
            <span className="sub" lang="en">
              {sub}
            </span>
          )}
        </span>
        <span className="state">
          {note && <span className="chip">{note}</span>}
          {done} / {total}
        </span>
      </a>
    </li>
  )
}

export function UnitList({ units, showLevel }: { units: Unit[]; showLevel?: boolean }) {
  const p = useProgress()
  return (
    <ol className="list">
      {units.map((u, i) => {
        const s = unitStats(p, u)
        return (
          <Row
            key={u.id}
            href={`#/unit/${u.id}`}
            no={i + 1}
            title={u.title}
            sub={u.words.slice(0, 4).map((w) => w.en).join(', ')}
            note={showLevel ? `레벨 ${u.level}` : undefined}
            done={s.learned}
            total={s.total}
            pct={s.pct}
          />
        )
      })}
    </ol>
  )
}
