import { chooseLevel, LevelPicker } from '../components/LevelPicker'
import { Star } from '../components/Feedback'
import { Gem, Mascot } from '../components/Mascot'
import { Ring, Ruled, Speaker } from '../components/ui'
import { UnitList } from '../components/UnitList'
import { LEVELS, levelByNumber } from '../data/levels'
import { purposeUnits, validPurposes } from '../data/purposes'
import type { Unit } from '../data/words'
import { weekDays, weekPoints } from '../lib/league'
import { dayKey, dueWords, LEARNED, levelStats, retryCount, streak, unitStats, wordState } from '../lib/progress'
import { BADGES, canClaim, gems, worn } from '../lib/goals'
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
  const retry = retryCount(p)
  const due = dueWords(p).length
  const { goal } = p.settings
  const today = p.days[dayKey(Date.now())] ?? 0
  const rewards = BADGES.filter((b) => canClaim(p, b)).length
  const started = Object.keys(p.days).length > 0

  return (
    <>
      <section className="hero panel">
        {unit && word ? (
          <>
            <p className="sub">{unit.title}</p>
            <div className="hero-word">
              <Ruled>{word.en}</Ruled>
              <Speaker text={word.en} />
            </div>
            <p className="hero-ko">{word.ko}</p>
            <a className="btn primary" href={`#/unit/${unit.id}/learn`}>
              {started ? '이어서 학습하기' : '첫 단어부터 시작하기'}
            </a>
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
        <a className="btn random" href="#/random">
          랜덤으로 풀기
        </a>
        <p className="sub center">순서 없이 단어, 문장, 문법이 섞여 나와요.</p>
      </section>

      <section className="today panel" aria-label="오늘의 진도">
        <Ring value={(today / goal) * 100} size={76} label="오늘 목표">
          <b>{today}</b>
        </Ring>
        <p className="today-goal">
          <b>{today >= goal ? '오늘 목표를 채웠어요' : `오늘 ${goal - today}문제 남았어요`}</b>
          <span className="sub">하루 목표 {goal}문제</span>
        </p>
        <dl>
          <div>
            <dt>연속 공부</dt>
            <dd>{streak(p)}일</dd>
          </div>
          <div>
            <dt>레벨 {level.n} 단어</dt>
            <dd>
              {stats.learned}
              <small> / {stats.words}</small>
            </dd>
          </div>
        </dl>
      </section>

      <nav className="buddy panel" aria-label="보상과 리그">
        <a href="#/buddy">
          <Mascot items={worn(p)} size={60} />
          <span>
            <b>또박이</b>
            <span className="sub">
              <Gem /> {gems(p)}
            </span>
          </span>
        </a>
        <a href="#/badges">
          <b>도전 과제</b>
          <span className={rewards ? 'chip hot' : 'sub'}>{rewards ? `보상 ${rewards}개` : '진행 중'}</span>
        </a>
        <a href="#/league">
          <b>리그전</b>
          <span className="sub">이번 주 {weekPoints(p.days, weekDays(dayKey(Date.now())))}점</span>
        </a>
      </nav>

      {retry + due > 0 && (
        <a className="due" href="#/review">
          <Star />
          <span>
            {retry > 0 && (
              <>
                다시 연습할 문제 <b>{retry}개</b>
              </>
            )}
            {retry > 0 && due > 0 && ', '}
            {due > 0 && (
              <>
                잊기 전에 볼 단어 <b>{due}개</b>
              </>
            )}
          </span>
          <span className="go">복습하기</span>
        </a>
      )}

      <section className="choose panel">
        <LevelPicker />
        <a className="purpose-link" href="#/purposes">
          <span>
            공부 목적 <b>{purposes.length ? purposes.map((x) => x.name).join(', ') : '아직 고르지 않았어요'}</b>
          </span>
          <span className="go">{purposes.length ? '바꾸기' : '고르기'}</span>
        </a>
      </section>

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
