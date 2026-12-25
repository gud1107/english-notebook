import { useEffect, useRef, useState } from 'react'
import { canListen, listen } from '../lib/listen'
import { hush } from '../lib/speech'

/** Microphone state for one question. `onHeard` gets the browser's guesses, best first. */
export function useMic(onHeard: (guesses: string[]) => void) {
  const [on, setOn] = useState(false)
  const [note, setNote] = useState('')
  const session = useRef<ReturnType<typeof listen> | null>(null)
  const heard = useRef(onHeard)
  heard.current = onHeard
  useEffect(() => () => session.current?.cancel(), [])

  const toggle = () => {
    if (on) return session.current?.stop()
    // Otherwise the microphone hears the example voice.
    hush()
    setNote('')
    setOn(true)
    try {
      session.current = listen(({ guesses, error }) => {
        setOn(false)
        if (error) setNote(error)
        else heard.current(guesses)
      })
    } catch {
      setOn(false)
      setNote('음성 인식을 시작하지 못했어요. 잠시 뒤에 다시 해 주세요.')
    }
  }
  return { on, note, setNote, toggle }
}

export function MicButton({ mic, help }: { mic: ReturnType<typeof useMic>; help: string }) {
  return (
    <>
      <button type="button" className={mic.on ? 'mic is-on' : 'mic'} aria-label={mic.on ? '말하기 끝내기' : '눌러서 말하기'} onClick={mic.toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
          <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" />
        </svg>
      </button>
      <p className="speak-help" role="status">
        {mic.on ? '듣고 있어요.' : mic.note || help}
      </p>
    </>
  )
}

export const MicPrivacy = () =>
  canListen && (
    <p className="sub center">음성은 브라우저의 음성 인식 서비스(구글, 애플 등)로 보내져 글자로 바뀌어요. 이 사이트에는 저장하지 않아요.</p>
  )
