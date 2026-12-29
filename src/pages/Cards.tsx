import { useState } from 'react'
import { FlashCard } from '../components/FlashCard'
import { LevelTag } from '../components/Level'
import { StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { levelByNumber } from '../data/levels'
import { unitUse } from '../data/uses'
import type { Unit } from '../data/words'
import { answerWord } from '../lib/progress'
import { update } from '../lib/store'

export function Cards({ unit }: { unit: Unit }) {
  const [deck, setDeck] = useState(unit.words)
  const [i, setI] = useState(0)
  const [round, setRound] = useState(0)
  const [unknown, setUnknown] = useState<string[]>([])
  const back = `#/unit/${unit.id}`
  const word = deck[i]

  const answer = (known: boolean) => {
    update((x) => answerWord(x, word.en, known, 'card'))
    if (!known) setUnknown([...unknown, word.en])
    setI(i + 1)
  }
  const restart = (words: Unit['words']) => {
    setDeck(words)
    setI(0)
    setUnknown([])
    setRound(round + 1)
  }

  return (
    <StudyShell back={back} title={`${unit.title} 플래시카드`} done={i} total={deck.length}>
      {word ? (
        <section className="question">
          <LevelTag level={levelByNumber(unit.level)} />
          <UseNote use={unitUse(unit)} />
          <FlashCard key={`${round}-${i}`} word={word} onAnswer={answer} />
        </section>
      ) : (
        <section className="done">
          <p className="big">
            {deck.length}장 중 {deck.length - unknown.length}장을 알고 있어요.
          </p>
          {unknown.length > 0 && (
            <button type="button" className="btn primary" onClick={() => restart(deck.filter((w) => unknown.includes(w.en)))}>
              모르는 {unknown.length}장만 다시 보기
            </button>
          )}
          <a className={unknown.length ? 'btn' : 'btn primary'} href={`${back}/learn`}>
            학습하기로 이어가기
          </a>
          <button type="button" className="btn" onClick={() => restart(unit.words)}>
            처음부터 다시
          </button>
        </section>
      )}
    </StudyShell>
  )
}
