import { useState } from 'react'
import { nudge } from '../lib/fx'
import { saidWord, synonymIn } from '../lib/grade'
import { Close } from './Close'
import { MicButton, MicPrivacy, useMic } from './Mic'

/** Say one word. Only giving up, or saying the `rival` word instead, counts as a mistake. */
export function SayInput({ word, rival, onAnswer, other }: {
  word: string
  /** A word that differs in one sound. */
  rival?: string
  onAnswer: (ok: boolean) => void
  /** Another way to answer, for when speaking is not possible right now. */
  other?: { label: string; onClick: () => void }
}) {
  const [done, setDone] = useState(false)
  const [close, setClose] = useState('')
  const finish = (ok: boolean) => {
    setDone(true)
    onAnswer(ok)
  }
  const mic = useMic((guesses) => {
    if (saidWord(guesses, word)) return finish(true)
    if (rival && saidWord(guesses, rival)) {
      mic.setNote(`"${rival}"로 들렸어요.`)
      return finish(false)
    }
    const synonym = rival ? undefined : synonymIn(guesses, word)
    if (synonym) {
      nudge()
      return setClose(synonym)
    }
    mic.setNote(`"${guesses[0]}"로 들렸어요. 다시 말해 보세요.`)
  })
  return (
    <div className="speak">
      {done ? (
        <p className="speak-help">{mic.note}</p>
      ) : (
        <>
          {close && <Close said={close} answer={word} />}
          <MicButton mic={mic} help="마이크를 누르고 영어로 말해 보세요." />
          <MicPrivacy />
          <div className="row">
            {other && (
              <button type="button" className="btn" onClick={other.onClick}>
                {other.label}
              </button>
            )}
            <button type="button" className="btn" onClick={() => finish(false)}>
              모르겠어요
            </button>
          </div>
        </>
      )}
    </div>
  )
}
