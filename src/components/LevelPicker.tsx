import { LEVELS, levelByNumber } from '../data/levels'
import { setSettings } from '../lib/progress'
import { update, useProgress } from '../lib/store'

export const chooseLevel = (level: number) => update((p) => setSettings(p, { level }))

/** Turn the difficulty up or down from wherever the learner is. */
export function LevelPicker() {
  const level = levelByNumber(useProgress().settings.level)
  return (
    <section className="level-picker" aria-label="난이도">
      <button type="button" aria-label="난이도 낮추기" disabled={level.n === 1} onClick={() => chooseLevel(level.n - 1)}>
        −
      </button>
      <p aria-live="polite">
        <b>
          레벨 {level.n} {level.name}
        </b>
        <a href="#/levels">레벨별 수준 보기</a>
      </p>
      <button type="button" aria-label="난이도 높이기" disabled={level.n === LEVELS.length} onClick={() => chooseLevel(level.n + 1)}>
        +
      </button>
    </section>
  )
}
