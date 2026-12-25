import { useEffect, useRef, useState } from 'react'
import { gradeSpeech, type Mark } from '../lib/grade'
import { canListen, listen } from '../lib/listen'
import { canSpeak, hush } from '../lib/speech'
import { Speaker } from './ui'

/** Read a sentence aloud. A miss may be the microphone's fault, so it is never counted as a mistake. */
export function SpeakInput({ sentence, onDone, onSkip }: { sentence: string; onDone: () => void; onSkip: () => void }) {
  const [on, setOn] = useState(false)
  const [error, setError] = useState('')
  const [words, setWords] = useState<Mark[] | null>(null)
  const [done, setDone] = useState(false)
  const session = useRef<ReturnType<typeof listen> | null>(null)
  useEffect(() => () => session.current?.cancel(), [])

  const start = () => {
    // Otherwise the microphone hears the example voice.
    hush()
    setError('')
    setOn(true)
    try {
      session.current = listen(({ guesses, error: problem }) => {
        setOn(false)
        if (problem) return setError(problem)
        const r = gradeSpeech(guesses, sentence)
        setWords(r.words)
        if (!r.ok) return setError('색이 다른 단어를 천천히 다시 말해 보세요.')
        setDone(true)
        onDone()
      })
    } catch {
      setOn(false)
      setError('음성 인식을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.')
    }
  }

  return (
    <div className="speak">
      <div className="prompt">
        <p className="sentence" lang="en">
          {words ? words.map((w, i) => <span key={i} className={w.ok ? 'said' : 'unsaid'}>{`${w.ch} `}</span>) : sentence}
        </p>
        {canSpeak && <Speaker text={sentence} />}
      </div>
      {!done &&
        (canListen ? (
          <>
            <button type="button" className={on ? 'mic is-on' : 'mic'} aria-label={on ? '말하기 끝내기' : '눌러서 말하기'} onClick={() => (on ? session.current?.stop() : start())}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" />
              </svg>
            </button>
            <p className="speak-help" role="status">
              {on ? '듣고 있어요. 문장을 읽어 주세요.' : error || '마이크를 누르고 문장을 읽어 보세요.'}
            </p>
            <p className="sub center">음성은 브라우저의 음성 인식 서비스(구글, 애플 등)로 보내져 글자로 바뀌어요. 이 사이트에는 저장하지 않아요.</p>
          </>
        ) : (
          <p className="speak-help">이 브라우저는 음성 인식을 지원하지 않아요. 소리를 듣고 따라 읽은 뒤 넘어가세요.</p>
        ))}
      {!done && (
        <button type="button" className="btn wide" onClick={onSkip}>
          {canListen ? '건너뛰기' : '따라 읽었어요'}
        </button>
      )}
    </div>
  )
}
