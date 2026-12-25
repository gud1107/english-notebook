import { useMemo, useState } from 'react'
import { LevelPicker } from '../components/LevelPicker'
import { Choice } from '../components/Choice'
import { SpellInput } from '../components/SpellInput'
import { Bar, NextButton, Speaker, StudyShell } from '../components/ui'
import { levelByNumber } from '../data/levels'
import { fillBlank, LESSONS, type GrammarQ, type Lesson } from '../data/grammar'
import { answerGrammar, lessonStats } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { speak } from '../lib/speech'
import { getProgress, update, useProgress } from '../lib/store'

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
          return (
            <li key={l.id}>
              <a href={`#/grammar/${l.id}`}>
                <span className="no">{i + 1}</span>
                <span className="name">{l.title}</span>
                <span className="state">
                  {s.right === s.total ? <span className="good">완료</span> : `${s.right} / ${s.total}`}
                  <Bar value={(s.right / s.total) * 100} label={`${l.title} 진도`} />
                </span>
              </a>
            </li>
          )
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
          item={lesson.questions[index]}
          onAnswer={(ok) => update((p) => answerGrammar(p, lesson.id, index, ok))}
          onNext={() => setPos(pos + 1)}
        />
      ) : (
        <section className="done">
          <p className="big">
            {s.total}문제 중 {s.right}문제를 맞혔어요.
          </p>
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

function GrammarQuestion({ item, onAnswer, onNext }: { item: GrammarQ; onAnswer: (ok: boolean) => void; onNext: () => void }) {
  const [ok, setOk] = useState<boolean | null>(null)
  const options = useMemo(() => shuffle(item.options ?? []).map((o) => ({ key: o, label: o })), [item])
  const [before, after] = item.q.split('___')

  const answer = (right: boolean) => {
    setOk(right)
    onAnswer(right)
    if (getProgress().settings.sound) speak(fillBlank(item.q, item.a))
  }

  return (
    <section className="question">
      <h2 className="ask">{item.options ? '빈칸에 맞는 말을 고르세요' : '빈칸에 맞는 말을 쓰세요'}</h2>
      <div className="prompt column">
        <p className="sentence" lang="en">
          {before}
          <span className={ok === null ? 'gap' : 'gap filled'}>{ok === null ? '\u00a0' : item.a}</span>
          {after}
        </p>
        <p className="sub">{item.ko}</p>
        {item.hint && <p className="hint">{item.hint}</p>}
      </div>
      {item.options ? (
        <Choice options={options} answer={item.a} lang="en" onAnswer={answer} />
      ) : (
        <SpellInput answer={item.a} alt={item.alt} onAnswer={answer} />
      )}
      {ok !== null && (
        <div className="feedback">
          <div role="status">
            <p className={ok ? 'verdict good' : 'verdict bad'}>{ok ? '맞았어요!' : '아쉬워요. 정답을 확인해 보세요.'}</p>
            <p>{item.why}</p>
          </div>
          <NextButton onClick={onNext} />
        </div>
      )}
    </section>
  )
}
