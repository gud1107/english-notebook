import { useEffect, useRef, useState } from 'react'
import { nudge } from '../lib/fx'

export interface Option {
  key: string
  label: string
}

/** Multiple choice answered by tapping or with the number keys. */
export function Choice({ options, answer, near = [], lang, onAnswer }: {
  options: Option[]
  answer: string
  /** Keys of options that mean the same. Picking one is no mistake, the learner picks again. */
  near?: string[]
  lang: 'en' | 'ko'
  onAnswer: (ok: boolean) => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [tried, setTried] = useState<string[]>([])
  const pick = (key: string) => {
    if (picked !== null || tried.includes(key)) return
    if (near.includes(key)) {
      nudge()
      return setTried([...tried, key])
    }
    setPicked(key)
    onAnswer(key === answer)
  }
  const pickRef = useRef(pick)
  pickRef.current = pick

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const o = options[Number(e.key) - 1]
      if (o) pickRef.current(o.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [options])

  const last = options.find((o) => o.key === tried.at(-1))
  return (
    <div className="choices">
      {last && picked === null && (
        <div key={last.key} className="close-call" role="status">
          <p>
            <b>뜻은 맞아요!</b>
          </p>
          <p>
            <b lang={lang}>{last.label}</b>도 비슷한 뜻이에요. 그런데 지금 원하는 답은 다른 보기예요.
          </p>
        </div>
      )}
      {options.map((o, i) => {
        const state = tried.includes(o.key) ? 'near' : picked === null ? '' : o.key === answer ? 'right' : o.key === picked ? 'wrong' : 'dim'
        return (
          <button key={o.key} type="button" className={`choice ${state}`} disabled={picked !== null || state === 'near'} onClick={() => pick(o.key)}>
            <span className="num" aria-hidden="true">
              {i + 1}
            </span>
            <span lang={lang}>{o.label}</span>
            {state === 'near' && <span className="tag">비슷한 뜻</span>}
            {state === 'right' && <span className="tag">정답</span>}
            {state === 'wrong' && <span className="tag">내가 고른 답</span>}
          </button>
        )
      })}
    </div>
  )
}
