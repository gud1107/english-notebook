import { useState, type FormEvent } from 'react'
import { nudge } from '../lib/fx'
import { grade, hasHangul, synonymIn, tidy, type Grade } from '../lib/grade'
import { Close } from './Close'
import { Letters } from './ui'

/** Phones like to "fix" spelling, which would defeat the exercise. */
const RAW_INPUT = { autoCapitalize: 'none', autoCorrect: 'off', autoComplete: 'off', spellCheck: false, lang: 'en' } as const

export function SpellInput({ answer, alt, onAnswer }: {
  answer: string
  alt?: string[]
  onAnswer: (ok: boolean) => void
}) {
  const [value, setValue] = useState('')
  const [hint, setHint] = useState(false)
  const [result, setResult] = useState<Grade | null>(null)
  const [close, setClose] = useState('')
  const hangul = hasHangul(value)

  const finish = (input: string) => {
    const g = grade(input, answer, alt)
    setResult(g)
    onAnswer(g.ok)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (result || hangul || !tidy(value)) return
    const synonym = grade(value, answer, alt).ok ? undefined : synonymIn([value], answer)
    if (synonym) {
      nudge()
      setClose(synonym)
      return setValue('')
    }
    finish(value)
  }

  if (result) return <SpellResult result={result} answer={answer} />

  return (
    <form className="spell" onSubmit={submit}>
      <input
        {...RAW_INPUT}
        className="ruled"
        aria-label="영어로 입력하세요"
        autoFocus
        value={value}
        maxLength={40}
        onChange={(e) => setValue(e.target.value)}
      />
      {close && <Close said={close} answer={answer} />}
      <p className="spell-help" aria-live="polite">
        {hangul ? (
          <strong className="warn">한글로 입력되고 있어요. 한/영 키를 눌러 영어로 바꿔 주세요.</strong>
        ) : (
          <>
            {answer.replace(/[^A-Za-z]/g, '').length}글자
            {hint ? (
              <>
                , 첫 글자는 <b lang="en">{answer[0]}</b>
              </>
            ) : (
              <button type="button" className="link" onClick={() => setHint(true)}>
                첫 글자 보기
              </button>
            )}
          </>
        )}
      </p>
      <div className="row">
        <button type="button" className="btn" onClick={() => finish('')}>
          모르겠어요
        </button>
        <button type="submit" className="btn primary" disabled={hangul || !tidy(value)}>
          확인
        </button>
      </div>
    </form>
  )
}

function SpellResult({ result, answer }: { result: Grade; answer: string }) {
  if (result.ok)
    return (
      <div className="spell">
        <p className="ruled good" lang="en">
          {result.note === 'alt' ? result.typed.map((m) => m.ch).join('') : answer}
        </p>
        {result.note === 'case' && /[A-Z]/.test(answer) && (
          <p className="spell-help">
            맞았어요. 다만 <b lang="en">{answer}</b>처럼 대문자로 시작해요.
          </p>
        )}
        {result.note === 'alt' && (
          <p className="spell-help">
            이것도 맞는 표현이에요. 이 연습장에서는 <b lang="en">{answer}</b>로 배워요.
          </p>
        )}
      </div>
    )
  return (
    <div className="spell">
      {result.typed.length > 0 && (
        <p className="ruled mine">
          <span className="sr-only">내가 쓴 답: </span>
          <Letters marks={result.typed} bad="extra" />
        </p>
      )}
      <p className="ruled">
        <span className="sr-only">정답: </span>
        {result.typed.length > 0 ? <Letters marks={result.answer} bad="missing" /> : <span lang="en">{answer}</span>}
      </p>
    </div>
  )
}

/** After a mistake: copy the right spelling once before moving on. */
export function CopyPractice({ answer, onDone }: { answer: string; onDone: () => void }) {
  const [value, setValue] = useState('')
  const right = tidy(value).toLowerCase() === tidy(answer).toLowerCase()
  return (
    <form
      className="copy"
      onSubmit={(e) => {
        e.preventDefault()
        if (right) onDone()
      }}
    >
      <label>
        정답을 보고 한 번 따라 써 보세요
        <input {...RAW_INPUT} className="copy-input" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
      </label>
      <div className="row">
        <button type="button" className="btn" onClick={onDone}>
          건너뛰기
        </button>
        <button type="submit" className="btn primary" disabled={!right}>
          다음
        </button>
      </div>
    </form>
  )
}
