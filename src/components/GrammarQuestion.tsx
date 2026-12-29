import { useMemo, useState, type ReactNode } from 'react'
import { fillBlank, type Lesson } from '../data/grammar'
import { lessonUse } from '../data/uses'
import { react } from '../lib/fx'
import { answerGrammar } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { useSpeakAfter } from '../lib/speech'
import { update } from '../lib/store'
import { Choice } from './Choice'
import { Feedback } from './Feedback'
import { SpellInput } from './SpellInput'
import { NextButton } from './ui'
import { UseNote } from './UseNote'

export function GrammarQuestion({ lesson, index, retry, typed, tools, onNext }: {
  lesson: Lesson
  index: number
  retry?: boolean
  /** Write the answer although there are options (harder). */
  typed?: boolean
  /** Shown until the question is answered. */
  tools?: ReactNode
  onNext: (ok: boolean) => void
}) {
  const item = lesson.questions[index]
  const choose = !!item.options && !typed
  const [ok, setOk] = useState<boolean | null>(null)
  const [combo, setCombo] = useState(0)
  const options = useMemo(() => shuffle(item.options ?? []).map((o) => ({ key: o, label: o })), [item])
  const [before, after] = item.q.split('___')
  useSpeakAfter(ok !== null, fillBlank(item.q, item.a))

  const answer = (right: boolean) => {
    setOk(right)
    setCombo(react(right))
    update((p) => answerGrammar(p, lesson.id, index, right, Date.now(), retry))
  }

  return (
    <section className="question">
      <h2 className="ask">
        {choose ? '빈칸에 맞는 말을 고르세요' : '빈칸에 맞는 말을 쓰세요'}
        {retry && <span className="chip">다시 풀기</span>}
      </h2>
      <UseNote use={lessonUse(lesson)} />
      <div className="prompt column">
        <p className="sentence" lang="en">
          {before}
          <span className={ok === null ? 'gap' : 'gap filled'}>{ok === null ? '\u00a0' : item.a}</span>
          {after}
        </p>
        <p className="sub">{item.ko}</p>
        {item.hint && <p className="hint">{item.hint}</p>}
      </div>
      {choose ? (
        <Choice options={options} answer={item.a} lang="en" onAnswer={answer} />
      ) : (
        <SpellInput answer={item.a} alt={item.alt} onAnswer={answer} />
      )}
      {ok === null && tools}
      {ok !== null && (
        <Feedback ok={ok} combo={combo} retry={retry} action={<NextButton onClick={() => onNext(ok)} />}>
          <p>{item.why}</p>
        </Feedback>
      )}
    </section>
  )
}
