import { useState, type ReactNode } from 'react'
import type { Word } from '../data/words'
import { StudyShell } from './ui'
import { WordQuestion, type Kind } from './WordQuestion'

export interface Step {
  word: Word
  kind: Kind
}

/** A fixed list of questions followed by a result screen. */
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
  const [run, setRun] = useState(() => ({ id: 0, steps: makeSteps(), full: true }))
  const [results, setResults] = useState<boolean[]>([])
  const { steps } = run
  const step = steps[results.length]
  const missed = steps.filter((_, i) => results[i] === false)

  const next = (ok: boolean) => {
    const all = [...results, ok]
    setResults(all)
    // Retrying only the missed ones is practice, not a new score.
    if (all.length === steps.length && run.full) onFinish?.(all.filter(Boolean).length, all.length)
  }
  const restart = (list: Step[], full: boolean) => {
    setRun({ id: run.id + 1, steps: list, full })
    setResults([])
  }

  return (
    <StudyShell back={back} title={title} done={results.length} total={steps.length}>
      {step ? (
        <WordQuestion
          key={`${run.id}-${results.length}`}
          word={step.word}
          kind={step.kind}
          pool={pool(step.word)}
          copy={copy}
          onNext={next}
        />
      ) : (
        <section className="done">
          <p className="big">
            {steps.length}문제 중 {steps.length - missed.length}문제를 맞혔어요.
          </p>
          {missed.length > 0 ? (
            <>
              <ul className="missed">
                {missed.map(({ word, kind }) => (
                  <li key={word.en}>
                    <b lang="en">{kind === 'order' ? word.ex : word.en}</b>
                    <span>{kind === 'order' ? word.exKo : word.ko}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn primary" onClick={() => restart(missed, false)}>
                틀린 문제만 다시 풀기
              </button>
            </>
          ) : (
            <p>하나도 틀리지 않았어요.</p>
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
