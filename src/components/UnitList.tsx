import type { Unit } from '../data/words'
import { unitStats } from '../lib/progress'
import { useProgress } from '../lib/store'
import { Bar } from './ui'

export function UnitList({ units, showLevel }: { units: Unit[]; showLevel?: boolean }) {
  const p = useProgress()
  return (
    <ol className="list">
      {units.map((u, i) => {
        const s = unitStats(p, u)
        return (
          <li key={u.id}>
            <a href={`#/unit/${u.id}`}>
              <span className="no">{i + 1}</span>
              <span className="name">
                {u.title}
                <span className="sub">
                  {showLevel && `레벨 ${u.level} · `}
                  <span lang="en">
                    {u.words
                      .slice(0, 4)
                      .map((w) => w.en)
                      .join(', ')}
                  </span>
                </span>
              </span>
              <span className="state">
                {s.learned === s.total ? <span className="good">완료</span> : `${s.learned} / ${s.total}`}
                <Bar value={s.pct} label={`${u.title} 진도`} />
              </span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}
