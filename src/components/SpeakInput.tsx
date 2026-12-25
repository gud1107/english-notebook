import { useState } from 'react'
import { gradeSpeech, type Mark } from '../lib/grade'
import { canListen } from '../lib/listen'
import { canSpeak } from '../lib/speech'
import { MicButton, MicPrivacy, useMic } from './Mic'
import { Speaker } from './ui'

/** Read a sentence aloud. A miss may be the microphone's fault, so it is never counted as a mistake. */
export function SpeakInput({ sentence, onDone, onSkip }: { sentence: string; onDone: () => void; onSkip: () => void }) {
  const [words, setWords] = useState<Mark[] | null>(null)
  const [done, setDone] = useState(false)
  const mic = useMic((guesses) => {
    const r = gradeSpeech(guesses, sentence)
    setWords(r.words)
    if (!r.ok) return mic.setNote('색이 다른 단어를 천천히 다시 말해 보세요.')
    setDone(true)
    onDone()
  })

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
            <MicButton mic={mic} help="마이크를 누르고 문장을 읽어 보세요." />
            <MicPrivacy />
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
