import { Speaker } from '../components/ui'
import { UnitList } from '../components/UnitList'
import { PURPOSES, unitsOf } from '../data/purposes'
import { LEARNED, setSettings, wordState } from '../lib/progress'
import { update, useProgress } from '../lib/store'

const toggle = (id: string) =>
  update((p) => {
    const on = p.settings.purposes
    return setSettings(p, { purposes: on.includes(id) ? on.filter((x) => x !== id) : [...on, id] })
  })

export function Purposes() {
  const p = useProgress()
  const chosen = p.settings.purposes
  return (
    <>
      <h1>공부 목적</h1>
      <p className="lead">
        고른 목적의 단어가 이어서 학습하기, 루틴, 복습, 알림 퀴즈에 더 자주 나와요. 여러 개를 골라도 되고, 바꿔도 기록은 그대로 남아요.
      </p>
      <ul className="levels">
        {PURPOSES.map((x) => {
          const units = unitsOf(x)
          const words = units.flatMap((u) => u.words)
          const learned = words.filter((w) => wordState(p, w.en).level >= LEARNED).length
          return (
            <li key={x.id}>
              <label className="purpose-head">
                <span>
                  <b>{x.name}</b>
                  <span className="sub">{x.from}</span>
                </span>
                <input type="checkbox" role="switch" className="switch" aria-label={`${x.name} 고르기`} checked={chosen.includes(x.id)} onChange={() => toggle(x.id)} />
              </label>
              <p>{x.about}</p>
              <div className="level-sample">
                <Speaker text={x.sample[0]} />
                <p>
                  <span lang="en">{x.sample[0]}</span>
                  <span className="sub">{x.sample[1]}</span>
                </p>
              </div>
              <details>
                <summary>
                  단어 {words.length}개 보기 (익힌 단어 {learned}개)
                </summary>
                <UnitList units={units} showLevel />
              </details>
            </li>
          )
        })}
      </ul>
      <a className="btn primary" href="#/">
        {chosen.length ? '고른 목적으로 공부하러 가기' : '단어 공부하러 가기'}
      </a>
    </>
  )
}
