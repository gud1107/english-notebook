import { useEffect, useMemo, useRef, useState } from 'react'
import { draw, links, MANY, take, type Box } from '../lib/qr'

/** Without `z` there is nothing to send. `what` tells what is inside, `marks` are saved after scanning. */
export interface Job {
  z?: Uint8Array
  what: string
  marks: string[]
}

/** The window on the computer. Works without internet. */
export function QrSend({ home, load, onSent, className }: { home: string; load: (all: boolean) => Promise<Job>; onSent: (marks: string[]) => void; className: string }) {
  const box = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const [job, setJob] = useState<Job>()
  const [at, setAt] = useState(0)
  const [bad, setBad] = useState(false)
  const list = useMemo(() => (job?.z ? links(home, job.z) : []), [home, job])
  const last = at >= list.length - 1

  useEffect(() => {
    if (!open) return
    let on = true
    load(all).then(
      (j) => {
        if (!on) return
        setJob(j)
        setAt(0)
      },
      () => on && setBad(true),
    )
    return () => {
      on = false
    }
    // The record as it was on opening: the codes must not change while they are being scanned.
  }, [open, all])
  useEffect(() => {
    if (!open || !list[at]) return
    draw(canvas.current!, list[at])
    canvas.current!.focus()
  }, [open, list, at])
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => {
      const to = at + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)
      if (to === at || !list[to] || e.target instanceof HTMLSelectElement) return
      e.preventDefault()
      setAt(to)
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [open, list, at])

  const show = () => {
    setAll(false)
    setBad(false)
    setJob(undefined)
    setOpen(true)
    box.current!.showModal()
  }
  return (
    <>
      <button type="button" className={className} onClick={show}>QR로 보내기</button>
      <dialog ref={box} className="qrwin" aria-label="QR로 보내기" onClose={() => setOpen(false)}>
        <div className="qrbox">
          <canvas ref={canvas} hidden={!list.length} role="img" aria-label={`QR ${at + 1}번`} tabIndex={-1} />
          <div className="qrside">
            <h2>QR로 보내기</h2>
            <select aria-label="보낼 기록" value={all ? 'all' : 'new'} onChange={(e) => setAll(e.target.value === 'all')}>
              <option value="new">아직 안 보낸 것만</option>
              <option value="all">처음부터 전부</option>
            </select>
            {bad ? <p role="alert">이 브라우저에서는 QR을 만들지 못했어요. 크롬이나 엣지에서 열어 주세요.</p>
              : !job ? <p>만드는 중이에요.</p>
              : !list.length ? <p>{all ? '아직 기록이 없어요.' : "새로 보낼 것이 없어요. 휴대폰에 안 들어갔으면 위에서 '처음부터 전부'를 고르세요."}</p>
              : (
                <>
                  <p>{job.what}</p>
                  <p className="sub">휴대폰 카메라로 찍고 뜨는 주소를 누르세요.{list.length > 1 && " 한 장 찍을 때마다 '다음 QR'을 눌러요."} 휴대폰에 '합쳤어요'가 나오면 '다 찍었어요'를 누르세요.</p>
                  {list.length > MANY && <p role="note">{list.length}장이나 돼요. 처음 한 번은 복사로 옮기고, 다음부터 새로 푼 것만 QR로 보내는 편이 빨라요.</p>}
                  <div className="qrnav">
                    {list.length > 1 && <button type="button" className="btn" disabled={!at} onClick={() => setAt(at - 1)}>앞 QR</button>}
                    <b role="status">{at + 1} / {list.length}장</b>
                    {list.length > 1 && <button type="button" className="btn" disabled={last} onClick={() => setAt(at + 1)}>다음 QR</button>}
                  </div>
                </>
              )}
            <div className="qrend">
              <button type="button" className="btn" onClick={() => box.current!.close()}>닫기</button>
              {list.length > 0 && (
                <button
                  type="button"
                  className="btn primary"
                  disabled={!last}
                  onClick={() => {
                    onSent(job!.marks)
                    box.current!.close()
                  }}
                >
                  다 찍었어요
                </button>
              )}
            </div>
          </div>
        </div>
      </dialog>
    </>
  )
}

const read = (key: string): Box | undefined => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined
  } catch {
    return
  }
}
/**
 * The page a scanned code opens (#/in/…). `bring` merges the record and says what happened; undefined = unreadable,
 * and it throws the reason when nothing could be saved. The record is taken out of the address at once, so that
 * reloading does nothing and scanning the same code again still works.
 */
export function QrTake({ part, store, log, bring }: { part: string; store: string; log: string; bring: (z: Uint8Array<ArrayBuffer>) => Promise<string | undefined> }) {
  const [say, setSay] = useState({ title: '', text: '', end: true })
  const seen = useRef('')
  useEffect(() => {
    if (!part) {
      seen.current = ''
      return
    }
    if (seen.current === part) return
    seen.current = part
    history.replaceState(null, '', '#/in')
    dispatchEvent(new HashChangeEvent('hashchange'))
    const again = { title: '다시 찍어 주세요', text: 'QR을 끝까지 읽지 못했어요. 1번 QR부터 다시 찍어 주세요.', end: false }
    const got = take(part, read(store))
    if (!got) return setSay(again)
    try {
      if (got.z) localStorage.removeItem(store)
      else localStorage.setItem(store, JSON.stringify(got.box))
    } catch {
      return setSay({ title: '저장하지 못했어요', text: '브라우저 저장 공간이 모자라요. 시크릿 창이면 일반 창에서 열어 주세요.', end: false })
    }
    if (!got.z) return setSay({ title: `${got.box.n}장 중 ${got.box.n - got.left.length}장 받았어요`, text: `남은 QR: ${got.left.join(', ')}번. 컴퓨터 화면에서 '다음 QR'을 누르고 이어서 찍으세요. 모두 받아야 기록에 들어가요.`, end: false })
    bring(got.z).then((text) => setSay(text ? { title: '합쳤어요', text, end: true } : again), (e: Error) => setSay({ title: '저장하지 못했어요', text: e.message, end: false }))
  }, [part])
  if (!say.title) return part ? <p>받는 중이에요.</p> : <p>받을 QR이 없어요. <a href={log}>기록 보기</a></p>
  return (
    <div className="qrtake">
      <h1>{say.title}</h1>
      <p role="status">{say.text}</p>
      {say.end && <p>컴퓨터 화면에서 '다 찍었어요'를 누르세요.</p>}
      {say.end && <a className="btn primary" href={log}>기록 보기</a>}
    </div>
  )
}
