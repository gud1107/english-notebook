import { useState, type ReactNode } from 'react'
import { fillBlank, type Lesson } from '../data/grammar'
import type { Word } from '../data/words'
import { Star } from './Feedback'
import { GrammarQuestion } from './GrammarQuestion'
import { Ring, StudyShell } from './ui'
import { WordQuestion, type Kind } from './WordQuestion'

export type Step = { word: Word; kind: Kind } | { lesson: Lesson; index: number }

const SENTENCE_KINDS: Kind[] = ['order', 'hear', 'speak']

function solution(step: Step): [en: string, ko: string] {
  if ('lesson' in step) {
    const q = step.lesson.questions[step.index]
    return [fillBlank(q.q, q.a), q.ko]
  }
  const { word, kind } = step
  return SENTENCE_KINDS.includes(kind) ? [word.ex, word.exKo] : [word.en, word.ko]
}

const begin = (steps: Step[], id: number, full: boolean) => ({ id, steps, full, queue: steps.map((step) => ({ step, retry: false })) })

/**
 * A list of questions followed by a result screen. Missed questions come back at the end
 * of the list until they are right. The score counts first tries only.
 */
export function WordRun({ title, back, makeSteps, pool, copy, onFinish, more }: {
  title: string
  back: string
  makeSteps: () => Step[]
  pool: (w: Word) => readonly Word[]
  copy?: boolean
  onFinish?: (score: number, total: number) => void
  /** Extra link on the result screen. */
  more?: ReactNode
}) {
  const [run, setRun] = useState(() => begin(makeSteps(), 0, true))
  const [pos, setPos] = useState(0)
  const [solved, setSolved] = useState(0)
  const [missed, setMissed] = useState<Step[]>([])
  const [skipped, setSkipped] = useState(0)
  const { steps, queue } = run
  const total = steps.length
  const current = queue[pos]
  const score = total - missed.length - skipped

  /** `again` is false when a question is skipped without counting as a mistake. */
  const next = (ok: boolean, again = !ok) => {
    const { step, retry } = current
    const allMissed = again && !retry ? [...missed, step] : missed
    setMissed(allMissed)
    if (!ok && !again) setSkipped(skipped + 1)
    if (again) setRun({ ...run, queue: [...queue, { step, retry: true }] })
    else setSolved(solved + 1)
    // Practising only the missed ones is not a new score.
    if (pos === total - 1 && run.full) onFinish?.(total - allMissed.length, total)
    setPos(pos + 1)
  }
  const restart = (list: Step[]) => {
    setRun(begin(list, run.id + 1, false))
    setPos(0)
    setSolved(0)
    setMissed([])
    setSkipped(0)
  }

  const key = `${run.id}-${pos}`
  return (
    <StudyShell back={back} title={title} done={solved} total={total}>
      {current ? (
        'lesson' in current.step ? (
          <GrammarQuestion key={key} lesson={current.step.lesson} index={current.step.index} retry={current.retry} onNext={next} />
        ) : (
          <WordQuestion
            key={key}
            word={current.step.word}
            kind={current.step.kind}
            pool={pool(current.step.word)}
            copy={copy}
            retry={current.retry}
            onNext={next}
          />
        )
      ) : (
        <section className="done">
          <Ring value={total ? (score / total) * 100 : 100} size={148} label="맞힌 비율">
            <b>{score}</b>
            <span>/ {total}</span>
          </Ring>
          <p className="big">{score === total ? '모두 한 번에 맞혔어요!' : `한 번에 맞힌 문제 ${score}개`}</p>
          {missed.length > 0 && (
            <>
              <p className="again">
                <Star /> 틀린 {missed.length}문제는 복습에 담아 뒀어요
              </p>
              <ul className="missed panel">
                {missed.map(solution).map(([en, ko], i) => (
                  <li key={i}>
                    <b lang="en">{en}</b>
                    <span>{ko}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn primary" onClick={() => restart(missed)}>
                틀린 문제 다시 연습하기
              </button>
            </>
          )}
          {more}
          <a className={missed.length ? 'btn' : 'btn primary'} href={back}>
            돌아가기
          </a>
        </section>
      )}
    </StudyShell>
  )
}
