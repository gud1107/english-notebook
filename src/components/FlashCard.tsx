import { useEffect, useRef, useState } from 'react'
import type { Word } from '../data/words'
import { useProgress } from '../lib/store'
import { Speaker } from './ui'

/** One card to turn over. Right arrow = known, left arrow = not yet. Remount with a new `key` per card. */
export function FlashCard({ word, onAnswer }: { word: Word; onAnswer: (known: boolean) => void }) {
  const p = useProgress()
  const [flipped, setFlipped] = useState(false)
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat) return
    if (e.key === 'ArrowRight') onAnswer(true)
    if (e.key === 'ArrowLeft') onAnswer(false)
  }
  const keyRef = useRef(onKey)
  keyRef.current = onKey
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  return (
    <>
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
        <button type="button" className="btn" onClick={() => onAnswer(false)}>
          아직 몰라요
        </button>
        <button type="button" className="btn primary" onClick={() => onAnswer(true)}>
          알아요
        </button>
      </div>
    </>
  )
}
