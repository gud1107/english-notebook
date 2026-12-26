import { useState } from 'react'
import { LevelPicker } from '../components/LevelPicker'
import { Star } from '../components/Feedback'
import { GrammarQuestion } from '../components/GrammarQuestion'
import { Row } from '../components/UnitList'
import { Ring, Speaker, StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { levelByNumber } from '../data/levels'
import { LESSONS, type Lesson } from '../data/grammar'
import { lessonUse } from '../data/uses'
import { lessonStats } from '../lib/progress'
import { getProgress, useProgress } from '../lib/store'

export function GrammarList() {
  const p = useProgress()
  return (
    <>
      <h1>문법</h1>
      <p className="lead">짧은 설명을 읽고 8문제씩 풀어요. 위에서부터 차례로 하면 돼요.</p>
      <LevelPicker />
      <ol className="list">
        {levelByNumber(p.settings.level).lessons.map((l, i) => {
          const s = lessonStats(p, l.id, l.questions.length)
          return <Row key={l.id} href={`#/grammar/${l.id}`} no={i + 1} title={l.title} done={s.right} total={s.total} pct={(s.right / s.total) * 100} />
        })}
      </ol>
    </>
  )
}

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const s = lessonStats(useProgress(), lesson.id, lesson.questions.length)
  const next = LESSONS[LESSONS.indexOf(lesson) + 1]
  const complete = s.right === s.total
  const label =
    s.answered === 0
      ? '문제 풀기'
      : s.answered < s.total
        ? `이어서 풀기 (${s.total - s.answered}문제 남음)`
        : complete
          ? '다시 풀어 보기'
          : `틀린 ${s.total - s.right}문제 다시 풀기`

  return (
    <>
      <a className="back" href="#/grammar">
        문법 전체
      </a>
      <h1>{lesson.title}</h1>
      <p className="lead">{lesson.summary}</p>
      <UseNote use={lessonUse(lesson)} />
      <ul className="points">
        {lesson.points.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>

      <h2>예문</h2>
      <ul className="examples">
        {lesson.examples.map(([en, ko]) => (
          <li key={en}>
            <Speaker text={en} />
            <span lang="en">{en}</span>
            <span className="sub">{ko}</span>
          </li>
        ))}
      </ul>

      <h2>자주 하는 실수</h2>
      <p className="mistake">
        <span>
          <span className="tag-bad">틀림</span> <s lang="en">{lesson.mistake[0]}</s>
        </span>
        <span>
          <span className="tag-good">맞음</span> <b lang="en">{lesson.mistake[1]}</b>
        </span>
      </p>

      <div className="lesson-actions">
        <a className={complete && next ? 'btn' : 'btn primary'} href={`#/grammar/${lesson.id}/quiz`}>
          {label}
        </a>
        {complete && next && (
          <a className="btn primary" href={`#/grammar/${next.id}`}>
            다음: {next.title}
          </a>
        )}
      </div>
    </>
  )
}

/** Unanswered questions first, then the wrong ones, then everything again. */
function pending(lesson: Lesson): number[] {
  const saved = getProgress().grammar[lesson.id] ?? {}
  const all = lesson.questions.map((_, i) => i)
  const fresh = all.filter((i) => saved[i] === undefined)
  if (fresh.length) return fresh
  const wrong = all.filter((i) => !saved[i])
  return wrong.length ? wrong : all
}

export function GrammarQuiz({ lesson }: { lesson: Lesson }) {
  const [todo, setTodo] = useState(() => pending(lesson))
  const [pos, setPos] = useState(0)
  const [round, setRound] = useState(0)
  const s = lessonStats(useProgress(), lesson.id, lesson.questions.length)
  const back = `#/grammar/${lesson.id}`
  const next = LESSONS[LESSONS.indexOf(lesson) + 1]
  const index = todo[pos]

  return (
    <StudyShell back={back} title={lesson.title} done={pos} total={todo.length}>
      {index !== undefined ? (
        <GrammarQuestion
          key={`${round}-${pos}`}
          lesson={lesson}
          index={index}
          onNext={() => setPos(pos + 1)}
        />
      ) : (
        <section className="done">
          <Ring value={(s.right / s.total) * 100} size={148} label="맞힌 비율">
            <b>{s.right}</b>
            <span>/ {s.total}</span>
          </Ring>
          <p className="big">{s.right === s.total ? '이 강을 끝냈어요!' : `${s.total}문제 중 ${s.right}문제를 맞혔어요`}</p>
          {s.right < s.total && (
            <p className="again">
              <Star /> 틀린 문제는 복습에도 담아 뒀어요
            </p>
          )}
          {s.right < s.total ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setTodo(pending(lesson))
                setPos(0)
                setRound(round + 1)
              }}
            >
              틀린 {s.total - s.right}문제 다시 풀기
            </button>
          ) : (
            next && (
              <a className="btn primary" href={`#/grammar/${next.id}`}>
                다음: {next.title}
              </a>
            )
          )}
          <a className="btn" href={back}>
            설명 다시 보기
          </a>
        </section>
      )}
    </StudyShell>
  )
}
