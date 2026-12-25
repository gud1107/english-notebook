import { useEffect, useRef, useState } from 'react'

export interface Option {
  key: string
  label: string
}

/** Multiple choice answered by tapping or with the number keys. */
export function Choice({ options, answer, lang, onAnswer }: {
  options: Option[]
  answer: string
  lang: 'en' | 'ko'
  onAnswer: (ok: boolean) => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const pick = (key: string) => {
    if (picked !== null) return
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

  return (
    <div className="choices">
      {options.map((o, i) => {
        const state = picked === null ? '' : o.key === answer ? 'right' : o.key === picked ? 'wrong' : 'dim'
        return (
          <button key={o.key} type="button" className={`choice ${state}`} disabled={picked !== null} onClick={() => pick(o.key)}>
            <span className="num" aria-hidden="true">
              {i + 1}
            </span>
            <span lang={lang}>{o.label}</span>
            {state === 'right' && <span className="tag">정답</span>}
            {state === 'wrong' && <span className="tag">내가 고른 답</span>}
          </button>
        )
      })}
    </div>
  )
}
