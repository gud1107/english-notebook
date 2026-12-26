import { useEffect, useRef, useState } from 'react'
import { Speaker, StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { unitUse } from '../data/uses'
import type { Unit } from '../data/words'
import { answerWord } from '../lib/progress'
import { update, useProgress } from '../lib/store'

export function Cards({ unit }: { unit: Unit }) {
  const p = useProgress()
  const [deck, setDeck] = useState(unit.words)
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [unknown, setUnknown] = useState<string[]>([])
  const back = `#/unit/${unit.id}`
  const word = deck[i]

  const answer = (known: boolean) => {
    if (!word) return
    update((x) => answerWord(x, word.en, known, 'card'))
    if (!known) setUnknown([...unknown, word.en])
    setFlipped(false)
    setI(i + 1)
  }
  const restart = (words: Unit['words']) => {
    setDeck(words)
    setI(0)
    setUnknown([])
    setFlipped(false)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.repeat) return
    if (e.key === 'ArrowRight') answer(true)
    if (e.key === 'ArrowLeft') answer(false)
  }
  const keyRef = useRef(onKey)
  keyRef.current = onKey
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  return (
    <StudyShell back={back} title={`${unit.title} 플래시카드`} done={i} total={deck.length}>
      {word ? (
        <section className="question">
          <UseNote use={unitUse(unit)} />
          <button type="button" className="card" aria-label="카드 뒤집기" onClick={() => setFlipped(!flipped)} autoFocus>
            {flipped ? (
              <span className="card-back">
                <span className="meaning">{word.ko}</span>
                <span lang="en">{word.ex}</span>
                <span className="sub">{word.exKo}</span>
              </span>
            ) : (
              <span className="card-front">
                <span className="ruled center" lang="en">
                  {word.en}
                </span>
                {p.settings.pron && <span className="pron">{word.pron}</span>}
              </span>
            )}
            <span className="card-tip">{flipped ? '눌러서 단어 보기' : '눌러서 뜻 보기'}</span>
          </button>
          <div className="card-sound">
            <Speaker text={word.en} />
          </div>
          <div className="row">
            <button type="button" className="btn" onClick={() => answer(false)}>
              아직 몰라요
            </button>
            <button type="button" className="btn primary" onClick={() => answer(true)}>
              알아요
            </button>
          </div>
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
