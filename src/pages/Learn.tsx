import { useState } from 'react'
import { NextButton, Ruled, Speaker, StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { kindForLevel, WordQuestion, type Kind } from '../components/WordQuestion'
import { wordUse } from '../data/uses'
import type { Unit, Word } from '../data/words'
import { LEARNED, seeWord, unitStats, wordState } from '../lib/progress'
import { getProgress, update, useProgress } from '../lib/store'

/** How many words are in play at once, so beginners are not flooded. */
const WINDOW = 4

/** Words that are not learned yet. Built from saved data, so a session always resumes. */
const remaining = (unit: Unit) => unit.words.filter((w) => wordState(getProgress(), w.en).level < LEARNED)

export function Learn({ unit }: { unit: Unit }) {
  const p = useProgress()
  const [queue, setQueue] = useState(() => remaining(unit))
  const [turn, setTurn] = useState(0)
  /** Words missed in this session stay marked for review even when they are right a minute later. */
  const [missed, setMissed] = useState<string[]>([])
  // Fixed per turn: saving the answer changes the level while the feedback is still on screen.
  const [kind, setKind] = useState<Kind>(() => (queue[0] ? kindForLevel(wordState(getProgress(), queue[0].en).level) : 'spell'))
  const back = `#/unit/${unit.id}`
  const s = unitStats(p, unit)
  const word = queue[0]

  const next = (ok: boolean) => {
    const [head, ...rest] = queue
    if (!ok) setMissed([...missed, head.en])
    if (wordState(getProgress(), head.en).level < LEARNED) rest.splice(Math.min(WINDOW - 1, rest.length), 0, head)
    setQueue(rest)
    setTurn(turn + 1)
    if (rest[0]) setKind(kindForLevel(wordState(getProgress(), rest[0].en).level))
  }

  if (!word)
    return (
      <StudyShell back={back} title={`${unit.title} 학습`} done={s.total} total={s.total}>
        <section className="done">
          <Ruled className="center">Well done!</Ruled>
          <p>이 묶음의 단어 {s.total}개를 모두 쓸 수 있게 됐어요. 내일 복습에서 다시 만나요.</p>
          <a className="btn primary" href={`${back}/test`}>
            테스트로 확인하기
          </a>
          <a className="btn" href={back}>
            묶음으로 돌아가기
          </a>
        </section>
      </StudyShell>
    )

  return (
    <StudyShell back={back} title={`${unit.title} 학습`} done={s.learned} total={s.total} pct={s.pct}>
      {p.words[word.en] ? (
        <WordQuestion key={turn} word={word} kind={kind} pool={unit.words} copy retry={missed.includes(word.en)} onNext={next} />
      ) : (
        <Intro key={word.en} word={word} pron={p.settings.pron} />
      )}
    </StudyShell>
  )
}

function Intro({ word, pron }: { word: Word; pron: boolean }) {
  return (
    <section className="question">
      <h2 className="ask">새 단어</h2>
      <UseNote use={wordUse(word)} />
      <div className="prompt">
        <Ruled className="center">{word.en}</Ruled>
        <Speaker text={word.en} />
      </div>
      <p className="meaning">
        {word.ko}
        {pron && <span className="pron">{word.pron}</span>}
      </p>
      <p className="example">
        <span lang="en">{word.ex}</span>
        <span className="sub">{word.exKo}</span>
      </p>
      <NextButton onClick={() => update((p) => seeWord(p, word.en))}>확인했어요, 문제 풀기</NextButton>
    </section>
  )
}
