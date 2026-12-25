import { useMemo, useState } from 'react'
import { scramble } from '../lib/quiz'

/** Tap the word tiles in the right order. */
export function SentenceBuilder({ sentence, onAnswer }: { sentence: string; onAnswer: (ok: boolean) => void }) {
  const tiles = useMemo(() => scramble(sentence), [sentence])
  const [order, setOrder] = useState<number[]>([])
  const [checked, setChecked] = useState<boolean | null>(null)
  const built = order.map((i) => tiles[i]).join(' ')

  const check = () => {
    // Compare text, not tiles: identical words are interchangeable.
    const ok = built === sentence
    setChecked(ok)
    onAnswer(ok)
  }

  return (
    <div className="builder">
      <div className={`slots ${checked === null ? '' : checked ? 'right' : 'wrong'}`} aria-label="내가 만든 문장">
        {order.length === 0 && <span className="empty">아래 단어를 순서대로 눌러 보세요</span>}
        {order.map((i, pos) => (
          <button
            key={i}
            type="button"
            className="tile"
            lang="en"
            disabled={checked !== null}
            onClick={() => setOrder(order.filter((_, p) => p !== pos))}
          >
            {tiles[i]}
          </button>
        ))}
      </div>
      {checked === null ? (
        <>
          <div className="bank">
            {tiles.map((t, i) => (
              <button key={i} type="button" className="tile" lang="en" disabled={order.includes(i)} onClick={() => setOrder([...order, i])}>
                {t}
              </button>
            ))}
          </div>
          <div className="row">
            <button type="button" className="btn" disabled={!order.length} onClick={() => setOrder([])}>
              처음부터
            </button>
            <button type="button" className="btn primary" disabled={order.length !== tiles.length} onClick={check}>
              확인
            </button>
          </div>
        </>
      ) : (
        !checked && (
          <p className="answer-line">
            정답: <b lang="en">{sentence}</b>
          </p>
        )
      )}
    </div>
  )
}
