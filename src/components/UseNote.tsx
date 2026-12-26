import type { Use } from '../data/uses'
import { useProgress } from '../lib/store'

const MAX_PURPOSES = 3

/** Tells the learner where the current question helps in real life. */
export function UseNote({ use }: { use?: Use }) {
  const chosen = useProgress().settings.purposes
  if (!use) return null
  const mine = use.purposes.filter((p) => chosen.includes(p.id))
  const others = use.purposes.filter((p) => !chosen.includes(p.id))
  return (
    <div className="use">
      <p>
        <b>이럴 때 도움 돼요</b> {use.text}
      </p>
      {use.purposes.length > 0 && (
        <ul aria-label="관련 공부 목적">
          {[...mine, ...others].slice(0, MAX_PURPOSES).map((p) => (
            <li key={p.id} className={mine.includes(p) ? 'chip mine' : 'chip'}>
              {mine.includes(p) ? `내 목적: ${p.name}` : p.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
