import { useEffect, useRef, useState } from 'react'
import { isLink } from '../lib/link'
import { packAll, packNew, readMessage, unpackNew, writeMessage } from '../lib/message'
import { OFFLINE } from '../lib/offline'
import { officeFile, readSeed, seedHere } from '../lib/office'
import { mark } from '../lib/qr'
import { compare, itemKeys, learnedCount, mergeProgress, type Joined, type Progress } from '../lib/progress'
import { freshProgress, getSaveFailed, update, useProgress } from '../lib/store'
import { syncNow } from '../lib/sync'
import { joinedText, LinkSend, LinkTake } from './LinkShare'
import { QrSend, QrTake } from './Qr'

/** The phone always opens the site, also when the code was drawn by the HTML file. */
const HOME = 'https://english-notebook-cyan.vercel.app/'
const SENT = 'english-notebook:sent'

function sentMarks(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SENT) ?? '[]')
  } catch {
    return []
  }
}
function saveSent(marks: string[]) {
  try {
    localStorage.setItem(SENT, JSON.stringify(marks))
  } catch {
    /* then the same items are simply sent once more */
  }
}

async function makeQr(all: boolean) {
  const { news, marks, z } = await packNew(freshProgress(), all ? [] : sentMarks())
  const count = (x: object) => Object.keys(x).length
  const grammar = Object.values(news.grammar).reduce((n, g) => n + count(g), 0)
  const parts = [[count(news.words), '단어', '개'], [count(news.sentences), '문장', '개'], [grammar, '문법', '문제'], [count(news.sounds), '발음', '가지']] as const
  return { z, marks, what: parts.filter(([n]) => n).map(([n, name, unit]) => `${name} ${n}${unit}`).join(', ') || '출석과 설정' }
}

/** Merge a copy from another device, and count the learned words and what was new. */
function bring(data: Progress): Joined & { learned: number } {
  let learned = 0
  const joined = compare(itemKeys(data), itemKeys(freshProgress()))
  update((p) => {
    const next = mergeProgress(p, data)
    learned = learnedCount(next)
    return next
  })
  return { learned, ...joined }
}

const TAKEN = 'english-notebook:seed'
/** The HTML file with a record inside: merge it once, before the first screen. Again on every start would undo later changes. */
export async function takeSeed(): Promise<string> {
  const code = OFFLINE ? seedHere() : ''
  if (!code || localStorage.getItem(TAKEN) === mark(code)) return ''
  const data = await unpackNew(readSeed(code))
  if (!data) return '이 파일에 담긴 기록을 읽지 못했어요. 사이트에서 회사용 파일을 다시 받아 주세요.'
  const { learned, ...joined } = bring(data)
  if (getSaveFailed()) return '브라우저 저장 공간이 모자라 파일에 담긴 기록을 저장하지 못했어요.'
  // The account has these already, so the QR codes leave them out.
  saveSent([...new Set([...sentMarks(), ...(await packNew(data, [])).marks])])
  localStorage.setItem(TAKEN, mark(code))
  return joined.added ? `웹에서 공부한 기록을 합쳤어요. ${joinedText(joined)}. 익힌 단어는 ${learned}개예요.` : ''
}

function Office() {
  const [say, setSay] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true)
    setSay('파일을 만드는 중이에요. 파일이 커서 조금 걸려요.')
    try {
      await syncNow()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([await officeFile(await packAll(freshProgress()))], { type: 'text/html' }))
      a.download = '영어 연습장.html'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
      setSay('받았어요. 회사 PC로 옮겨 열면 기록이 저절로 합쳐져요. 내 기록이 들어 있으니 남에게 주지 마세요.')
    } catch {
      setSay('파일을 만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')
    }
    setBusy(false)
  }
  return (
    <>
      <p className="sub">인터넷이 없는 회사 PC로 가져갈 때는 회사용 파일을 받으세요. 지금까지의 기록이 파일 안에 들어 있어서 열기만 하면 돼요.</p>
      <div className="backup">
        <button type="button" className="btn" disabled={busy} onClick={() => void go()}>회사용으로 받기</button>
      </div>
      <p className="sub" role="status">{say}</p>
    </>
  )
}

async function takeQr(z: Uint8Array<ArrayBuffer>) {
  const data = await unpackNew(z)
  if (!data) return
  const { learned, ...joined } = bring(data)
  if (getSaveFailed()) throw new Error('브라우저 저장 공간이 모자라 합친 기록을 저장하지 못했어요.')
  const days = Object.keys(freshProgress().days).length
  return `${joinedText(joined)}. 이 기기의 기록과 합쳐서 공부한 날은 ${days}일, 익힌 단어는 ${learned}개예요. 늘 보던 수보다 훨씬 적으면 평소와 다른 브라우저로 열린 거예요.`
}

/** The page that a scanned QR code opens. */
export const Received = ({ part }: { part: string }) =>
  isLink(part) ? <LinkTake key={part} part={part} bring={bring} /> : <QrTake part={part} store="english-notebook:in" log="#/record" bring={takeQr} />

/** Take the record along as text: send today's study as a message, paste it on another device. */
export function Transfer() {
  const [tab, setTab] = useState<'link' | 'out' | 'in' | null>(null)
  const toggle = (t: 'link' | 'out' | 'in') => setTab(tab === t ? null : t)
  return (
    <>
      <h2 id="transfer">오늘 공부 내보내기, 가져오기</h2>
      <p className="sub">
        이 컴퓨터에서 공부한 것을 휴대폰으로 옮기려면 QR로 보내세요. 이 컴퓨터에 인터넷이 없어도 돼요. 카카오톡으로 옮기려면 링크로 보내세요. 메시지로 내보내서 다른 기기에 붙여 넣어도 이어서 공부할 수 있어요.
      </p>
      <div className="backup">
        <QrSend home={HOME} load={makeQr} onSent={saveSent} className="btn primary" />
        <button type="button" className="btn" aria-expanded={tab === 'link'} onClick={() => toggle('link')}>
          링크로 보내기
        </button>
        <button type="button" className="btn" aria-expanded={tab === 'out'} onClick={() => toggle('out')}>
          내보내기
        </button>
        <button type="button" className="btn" aria-expanded={tab === 'in'} onClick={() => toggle('in')}>
          가져오기
        </button>
      </div>
      {!OFFLINE && <Office />}
      {tab === 'link' && <LinkSend home={HOME} sent={sentMarks} />}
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
    const { learned, ...joined } = bring(data)
    setText('')
    setNote({ ok: true, text: `가져왔어요. ${joinedText(joined)}. 이 기기의 기록과 합쳐서 익힌 단어는 ${learned}개예요.` })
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
