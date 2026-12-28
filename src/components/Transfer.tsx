import { useEffect, useRef, useState } from 'react'
import { readMessage, writeMessage } from '../lib/message'
import { learnedCount, mergeProgress } from '../lib/progress'
import { update, useProgress } from '../lib/store'

/** Take the record along as text: send today's study as a message, paste it on another device. */
export function Transfer() {
  const [tab, setTab] = useState<'out' | 'in' | null>(null)
  const toggle = (t: 'out' | 'in') => setTab(tab === t ? null : t)
  return (
    <>
      <h2>오늘 공부 내보내기, 가져오기</h2>
      <p className="sub">오늘 공부한 내용을 메시지로 만들어요. 다른 기기에서 그 메시지를 붙여 넣으면 이어서 공부할 수 있어요.</p>
      <div className="backup">
        <button type="button" className="btn" aria-expanded={tab === 'out'} onClick={() => toggle('out')}>
          내보내기
        </button>
        <button type="button" className="btn" aria-expanded={tab === 'in'} onClick={() => toggle('in')}>
          가져오기
        </button>
      </div>
      {tab === 'out' && <Export />}
      {tab === 'in' && <Import />}
    </>
  )
}

function Export() {
  const p = useProgress()
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    let old = false
    writeMessage(p).then(
      (t) => !old && setText(t),
      () => !old && setNote('이 브라우저에서는 메시지를 만들지 못했어요. 브라우저를 업데이트하거나 크롬에서 열어 주세요.'),
    )
    return () => {
      old = true
    }
  }, [p])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      box.current?.select()
      if (!document.execCommand('copy')) return setNote('자동으로 복사하지 못했어요. 위의 글을 길게 누르거나 Ctrl+C로 복사해 주세요.')
    }
    setNote('복사했어요. 메신저나 메모에 붙여 넣으세요.')
  }

  return (
    <div className="transfer panel">
      <label>
        보낼 메시지
        <textarea ref={box} readOnly rows={10} value={text} />
      </label>
      <div className="backup">
        <button type="button" className="btn primary" disabled={!text} onClick={() => void copy()}>
          복사하기
        </button>
        {'share' in navigator && (
          // Closing the share sheet rejects too, and needs no message.
          <button type="button" className="btn" disabled={!text} onClick={() => void navigator.share({ text }).catch(() => {})}>
            메시지로 보내기
          </button>
        )}
      </div>
      <p className="sub" role="status">
        {note || '맨 아래 코드에 지금까지의 기록이 모두 들어 있어요. 지우지 말고 함께 보내 주세요.'}
      </p>
    </div>
  )
}

function Import() {
  const [text, setText] = useState('')
  const [note, setNote] = useState({ ok: true, text: '' })
  const load = async () => {
    const data = await readMessage(text)
    if (data === 'none') return setNote({ ok: false, text: '영어 연습장 코드가 없어요. 내보낸 메시지를 처음부터 끝까지 복사해서 붙여 넣어 주세요.' })
    if (data === 'cut') return setNote({ ok: false, text: '코드가 잘렸거나 바뀌었어요. 메시지 전체를 다시 복사해서 붙여 넣어 주세요.' })
    let learned = 0
    update((p) => {
      const next = mergeProgress(p, data)
      learned = learnedCount(next)
      return next
    })
    setText('')
    setNote({ ok: true, text: `가져왔어요. 이 기기의 기록과 합쳐서 익힌 단어는 ${learned}개예요.` })
  }
  return (
    <form
      className="transfer panel"
      onSubmit={(e) => {
        e.preventDefault()
        void load()
      }}
    >
      <label>
        받은 메시지 붙여 넣기
        <textarea rows={6} value={text} spellCheck={false} autoComplete="off" onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="backup">
        <button type="submit" className="btn primary" disabled={!text.trim()}>
          기록 가져오기
        </button>
      </div>
      <p className={note.ok ? 'sub' : 'bad'} role="status">
        {note.text || '이 기기의 기록은 지워지지 않고 합쳐져요.'}
      </p>
    </form>
  )
}
