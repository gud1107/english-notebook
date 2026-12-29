import { chosenModes, STUDY_MODES, usableModes, type StudyMode } from '../lib/modes'
import { setSettings } from '../lib/progress'
import { update, useProgress } from '../lib/store'

const save = (modes: StudyMode[]) => update((p) => setSettings(p, { modes }))

/** Choose one or more ways to study. "랜덤" mixes all of them. */
export function ModePicker() {
  const saved = useProgress().settings.modes
  const own = usableModes.filter((m) => saved.includes(m.id)).map((m) => m.id)
  const toggle = (id: StudyMode) => save(own.includes(id) ? own.filter((x) => x !== id) : [...own, id])
  return (
    <fieldset className="picker">
      <legend>학습 방식</legend>
      <button type="button" className="pick" aria-pressed={!own.length} onClick={() => save([])}>
        랜덤 (모두 섞기)
      </button>
      {usableModes.map((m) => (
        <button key={m.id} type="button" className="pick" aria-pressed={own.includes(m.id)} onClick={() => toggle(m.id)}>
          {m.name}
        </button>
      ))}
    </fieldset>
  )
}

export function modeSummary(saved: readonly string[]) {
  const own = chosenModes(saved)
  return own.length === usableModes.length ? '랜덤 (모두 섞기)' : STUDY_MODES.filter((m) => own.includes(m.id)).map((m) => m.name).join(', ')
}
