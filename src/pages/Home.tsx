import { chooseLevel, LevelPicker } from '../components/LevelPicker'
import { Bar, Ruled, Speaker } from '../components/ui'
import { UnitList } from '../components/UnitList'
import { LEVELS, levelByNumber } from '../data/levels'
import { purposeUnits, validPurposes } from '../data/purposes'
import type { Unit } from '../data/words'
import { dayKey, dueWords, LEARNED, levelStats, streak, unitStats, wordState } from '../lib/progress'
import { useProgress } from '../lib/store'

/** Purposes can cover many units. Home shows the next few. */
const NEXT_UNITS = 5

export function Home() {
  const p = useProgress()
  const level = levelByNumber(p.settings.level)
  const stats = levelStats(p, level)
  const open = (u: Unit) => unitStats(p, u).learned < u.words.length
  const purposes = validPurposes(p.settings.purposes)
  const nextUnits = purposeUnits(p.settings.purposes, level.n).filter(open)
  const unit = nextUnits[0] ?? level.units.find(open)
  const word = unit?.words.find((w) => wordState(p, w.en).level < LEARNED)
  const due = dueWords(p).length
  const today = p.days[dayKey(Date.now())] ?? 0
  const days = streak(p)
  const started = Object.keys(p.days).length > 0

  return (
    <>
      <section className="hero">
        {unit && word ? (
          <>
            <div className="hero-word">
              <Ruled>{word.en}</Ruled>
              <Speaker text={word.en} />
            </div>
            <p className="hero-ko">{word.ko}</p>
            <a className="btn primary" href={`#/unit/${unit.id}/learn`}>
              {started ? '이어서 학습하기' : '첫 단어부터 시작하기'}
            </a>
            <p className="sub">{unit.title}</p>
          </>
        ) : (
          <>
            <Ruled>Well done!</Ruled>
            <p className="hero-ko">
              레벨 {level.n}의 단어 {stats.words}개를 모두 익혔어요.
            </p>
            {level.n < LEVELS.length ? (
              <button type="button" className="btn primary" onClick={() => chooseLevel(level.n + 1)}>
                레벨 {level.n + 1}로 올리기
              </button>
            ) : (
              <a className="btn primary" href="#/review">
                복습하러 가기
              </a>
            )}
          </>
        )}
      </section>

      <section className="today" aria-label="오늘의 진도">
        <div>
          <p>
            오늘 <b>{today}</b> / {p.settings.goal}문제
            {today >= p.settings.goal && <span className="good"> 목표를 채웠어요</span>}
          </p>
          <Bar value={(today / p.settings.goal) * 100} label="오늘 목표" />
        </div>
        <p>
          연속 <b>{days}</b>일
        </p>
        <p>
          익힌 단어 <b>{stats.learned}</b> / {stats.words}
        </p>
      </section>

      {due > 0 && (
        <a className="due" href="#/review">
          잊어버리기 전에 다시 볼 단어가 <b>{due}개</b> 있어요
        </a>
      )}

      <LevelPicker />
      <a className="purpose-link" href="#/purposes">
        <span>
          공부 목적 <b>{purposes.length ? purposes.map((x) => x.name).join(', ') : '아직 고르지 않았어요'}</b>
        </span>
        <span className="go">{purposes.length ? '바꾸기' : '고르기'}</span>
      </a>

      {purposes.length > 0 && (
        <>
          <h2>내 목적에 맞는 단어 묶음</h2>
          {nextUnits.length > 0 ? <UnitList units={nextUnits.slice(0, NEXT_UNITS)} showLevel /> : <p>고른 목적의 단어를 모두 익혔어요.</p>}
          {nextUnits.length > NEXT_UNITS && (
            <a className="more" href="#/purposes">
              목적별 단어 모두 보기
            </a>
          )}
        </>
      )}

      <h2>레벨 {level.n} 단어 묶음</h2>
      <UnitList units={level.units} />
    </>
  )
}
