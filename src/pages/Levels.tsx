import { useState } from 'react'
import { Choice, type Option } from '../components/Choice'
import { chooseLevel } from '../components/LevelPicker'
import { Bar, NextButton, Speaker, StudyShell } from '../components/ui'
import { LEVELS, levelByNumber, type Level } from '../data/levels'
import { levelStats } from '../lib/progress'
import { choicesFor, shuffle } from '../lib/quiz'
import { useProgress } from '../lib/store'

export function Levels() {
  const p = useProgress()
  return (
    <>
      <h1>레벨별 수준</h1>
      <p className="lead">레벨은 언제든 올리거나 내릴 수 있어요. 바꿔도 지금까지의 기록은 그대로 남아요.</p>
      <a className="btn primary" href="#/levels/check">
        내 수준 확인하기 (최대 20문제)
      </a>
      <ol className="levels">
        {LEVELS.map((l) => {
          const s = levelStats(p, l)
          const current = l.n === p.settings.level
          return (
            <li key={l.n} className={current ? 'current' : undefined}>
              <h2>
                레벨 {l.n} {l.name}
                <span className="sub">대략 {l.school} 수준, 국제 기준 {l.cefr} 정도</span>
              </h2>
              <p>{l.about}</p>
              <h3>이런 분께 맞아요</h3>
              <ul className="points">
                {l.can.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <h3>이 정도 문장을 배워요</h3>
              <div className="level-sample">
                <Speaker text={l.sample[0]} />
                <p>
                  <span lang="en">{l.sample[0]}</span>
                  <span className="sub">{l.sample[1]}</span>
                </p>
              </div>
              <p className="sub">
                단어: {l.units.map((u) => u.title).join(', ')}
                <br />
                문법: {l.lessons.map((x) => x.title).join(' / ')}
              </p>
              <div className="level-foot">
                <div>
                  <p>
                    단어 {s.learned} / {s.words}, 문법 {s.lessonsDone} / {s.lessons}강
                  </p>
                  <Bar value={(s.learned / s.words) * 100} label={`레벨 ${l.n} 단어 진도`} />
                </div>
                {current ? (
                  <b className="good">지금 공부 중</b>
                ) : (
                  <button type="button" className="btn" onClick={() => chooseLevel(l.n)}>
                    레벨 {l.n}로 바꾸기
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}

interface CheckQ {
  level: number
  ask: string
  prompt: string
  sub?: string
  lang: 'en' | 'ko'
  options: Option[]
  answer: string
}

const PER_LEVEL = 5
const PASS = 4

/** Three words and two grammar questions from one level. */
function questionsFor(l: Level): CheckQ[] {
  const words = shuffle(l.units)
    .slice(0, 3)
    .map((u): CheckQ => {
      const w = shuffle(u.words)[0]
      return {
        level: l.n,
        ask: '무슨 뜻일까요?',
        prompt: w.en,
        lang: 'ko',
        options: choicesFor(w, u.words).map((x) => ({ key: x.en, label: x.ko })),
        answer: w.en,
      }
    })
  const grammar = shuffle(l.lessons)
    .slice(0, 2)
    .map((lesson): CheckQ => {
      const q = shuffle(lesson.questions.filter((x) => x.options))[0]
      return {
        level: l.n,
        ask: '빈칸에 맞는 말은?',
        prompt: q.q.replace('___', '____'),
        sub: q.ko,
        lang: 'en',
        options: shuffle(q.options!).map((o) => ({ key: o, label: o })),
        answer: q.a,
      }
    })
  return [...words, ...grammar]
}

/** Goes up level by level and stops at the first one that is still hard. Saves no study records. */
export function LevelCheck() {
  const [run, setRun] = useState(() => ({ id: 0, questions: LEVELS.flatMap(questionsFor) }))
  const [results, setResults] = useState<boolean[]>([])
  const [answered, setAnswered] = useState<boolean | null>(null)

  const scores = LEVELS.map((_, i) => results.slice(i * PER_LEVEL, (i + 1) * PER_LEVEL))
  const hard = scores.findIndex((s) => s.length === PER_LEVEL && s.filter(Boolean).length < PASS)
  const finished = hard >= 0 || results.length === run.questions.length
  const q = run.questions[results.length]

  if (finished) {
    const level = levelByNumber(hard >= 0 ? hard + 1 : LEVELS.length)
    return (
      <StudyShell back="#/levels" title="내 수준 확인" done={results.length} total={results.length}>
        <section className="done">
          <p className="big">
            레벨 {level.n} {level.name}부터 시작하면 좋아요
          </p>
          <p>{level.about}</p>
          <ul className="missed">
            {scores
              .filter((s) => s.length > 0)
              .map((s, i) => (
                <li key={i}>
                  <b>
                    레벨 {i + 1} {LEVELS[i].name}
                  </b>
                  <span>
                    {s.length}문제 중 {s.filter(Boolean).length}개 정답
                  </span>
                </li>
              ))}
          </ul>
          <a className="btn primary" href="#/" onClick={() => chooseLevel(level.n)}>
            레벨 {level.n}로 공부하기
          </a>
          <a className="btn" href="#/levels">
            다른 레벨 살펴보기
          </a>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setRun({ id: run.id + 1, questions: LEVELS.flatMap(questionsFor) })
              setResults([])
            }}
          >
            다시 확인하기
          </button>
        </section>
      </StudyShell>
    )
  }

  return (
    <StudyShell back="#/levels" title="내 수준 확인" done={results.length} total={run.questions.length}>
      <section className="question" key={`${run.id}-${results.length}`}>
        <h2 className="ask">
          {q.ask}
          <span>레벨 {q.level} 문제</span>
        </h2>
        <div className="prompt column">
          <p className="sentence" lang="en">
            {q.prompt}
          </p>
          {q.sub && <p className="sub">{q.sub}</p>}
        </div>
        <Choice options={q.options} answer={q.answer} lang={q.lang} onAnswer={setAnswered} />
        {answered !== null && (
          <div className="feedback">
            <p className={answered ? 'verdict good' : 'verdict bad'} role="status">
              {answered ? '맞았어요!' : '괜찮아요. 모르는 문제가 나와야 수준을 알 수 있어요.'}
            </p>
            <NextButton
              onClick={() => {
                setResults([...results, answered])
                setAnswered(null)
              }}
            />
          </div>
        )}
      </section>
    </StudyShell>
  )
}
