import { useState, type ReactNode } from 'react'
import { fillBlank, type Lesson } from '../data/grammar'
import { LEVELS, levelOf, levelOfLesson } from '../data/levels'
import type { Word } from '../data/words'
import { harderKind } from '../lib/modes'
import { getProgress } from '../lib/store'
import { Star } from './Feedback'
import { GrammarQuestion } from './GrammarQuestion'
import { chooseLevel } from './LevelPicker'
import { LevelTag, Tools } from './Level'
import { Ring, StudyShell } from './ui'
import { WordQuestion, type Kind } from './WordQuestion'

export type Step = { word: Word; kind: Kind } | { lesson: Lesson; index: number; typed?: boolean }

const SENTENCE_KINDS: Kind[] = ['order', 'hear', 'speak']

function solution(step: Step): [en: string, ko: string] {
  if ('lesson' in step) {
    const q = step.lesson.questions[step.index]
    return [fillBlank(q.q, q.a), q.ko]
  }
  const { word, kind } = step
  return SENTENCE_KINDS.includes(kind) ? [word.ex, word.exKo] : [word.en, word.ko]
}

/** The same question asked in a harder way, or undefined when there is none. */
function harderStep(step: Step): Step | undefined {
  if ('lesson' in step) return step.typed || !step.lesson.questions[step.index].options ? undefined : { ...step, typed: true }
  const kind = harderKind(step.kind, step.word.en.includes('/'))
  return kind && { ...step, kind }
}

const begin = (steps: Step[], id: number, full: boolean) => ({ id, steps, full, queue: steps.map((step) => ({ step, retry: false })) })

/**
 * A list of questions followed by a result screen. Missed questions come back at the end
 * of the list until they are right. The score counts first tries only.
 */
export function WordRun({ title, back, makeSteps, renew, fixed, pool, copy, onFinish, more }: {
  title: string
  back: string
  makeSteps: () => Step[]
  /** Makes other questions for the level chosen now. Without it, "another question" puts this one off. */
  renew?: (count: number) => Step[]
  /** A test: the questions stay as they are. */
  fixed?: boolean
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
  const [turn, setTurn] = useState(0)
  const [note, setNote] = useState('')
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
    setNote('')
  }

  /** Put other steps in place of the unanswered ones, starting with the question on screen. */
  const put = (list: Step[], text: string) => {
    const end = pos + list.length
    setRun({
      ...run,
      steps: [...steps.slice(0, pos), ...list, ...steps.slice(end)],
      queue: [...queue.slice(0, pos), ...list.map((step) => ({ step, retry: false })), ...queue.slice(end)],
    })
    setTurn(turn + 1)
    setNote(text)
  }
  const open = steps.slice(pos)
  const swap = renew ? () => put(renew(1), '') : open.length > 1 ? () => put([...open.slice(1), open[0]], '이 문제는 마지막에 다시 나와요') : undefined
  const level = getProgress().settings.level
  const harderList = open.map((step) => harderStep(step) ?? step)
  const harder =
    renew && level < LEVELS.length
      ? () => {
          chooseLevel(level + 1)
          put(renew(open.length), `난이도를 레벨 ${level + 1}${level === 2 ? '으로' : '로'} 올렸어요`)
        }
      : harderStep(open[0] ?? steps[0])
        ? () => put(harderList, '더 어려운 방식으로 바꿨어요')
        : undefined
  const tools = !fixed && pos < total && <Tools swap={swap} harder={harder} note={note} />
  const restart = (list: Step[]) => {
    setRun(begin(list, run.id + 1, false))
    setPos(0)
    setSolved(0)
    setMissed([])
    setSkipped(0)
  }

  const key = `${run.id}-${pos}-${turn}`
  return (
    <StudyShell back={back} title={title} done={solved} total={total}>
      {current && <LevelTag level={'lesson' in current.step ? levelOfLesson(current.step.lesson) : levelOf(current.step.word.en)} />}
      {current ? (
        'lesson' in current.step ? (
          <GrammarQuestion key={key} lesson={current.step.lesson} index={current.step.index} typed={current.step.typed} retry={current.retry} tools={tools} onNext={next} />
        ) : (
          <WordQuestion
            key={key}
            word={current.step.word}
            kind={current.step.kind}
            pool={pool(current.step.word)}
            copy={copy}
            retry={current.retry}
            tools={tools}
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
