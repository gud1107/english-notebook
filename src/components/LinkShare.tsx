import { useEffect, useRef, useState } from 'react'
import { messageOf } from '../lib/api'
import { IN_KAKAO, openOutside } from '../lib/inapp'
import { makeLink, readLink } from '../lib/link'
import type { Joined, Progress } from '../lib/progress'
import { freshProgress } from '../lib/store'
import { useAccount } from '../lib/sync'

/** What a merge did: "10 known + 25 new = 35", so that nobody fears counting twice. */
export const joinedText = ({ added, same }: Joined) =>
  !added && !same
    ? '옮길 기록이 없었어요'
    : added
      ? `새로 추가한 기록 ${added}개${same ? `, 이미 있어서 한 번만 남긴 기록 ${same}개` : ''}`
      : `${same}개가 모두 이미 있어서 새로 추가한 것은 없어요`

export function LinkSend({ home, sent }: { home: string; sent: () => string[] }) {
  const [link, setLink] = useState<{ url: string; days?: number } | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const box = useRef<HTMLInputElement>(null)

  const make = async () => {
    setBusy(true)
    setNote('')
    try {
      const made = await makeLink(home, freshProgress(), sent())
      if (made === 'empty') setNote('아직 보낼 기록이 없어요.')
      else if (made === 'long') setNote("인터넷이 없어서 짧은 링크를 만들지 못했고, 기록이 많아 주소에 담을 수도 없어요. 'QR로 보내기'나 '내보내기'를 써 주세요.")
      else setLink(made)
    } catch {
      setNote('이 브라우저에서는 링크를 만들지 못했어요. 크롬이나 엣지에서 열어 주세요.')
    }
    setBusy(false)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link!.url)
    } catch {
      box.current?.select()
      if (!document.execCommand('copy')) return setNote('자동으로 복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.')
    }
    setNote('복사했어요. 카카오톡 나와의 채팅에 붙여 넣고, 다른 기기에서 누르세요.')
  }

  return (
    <div className="transfer panel">
      <p>
        카카오톡 같은 메신저로 보낼 링크를 만들어요. 받은 쪽에서 누르면 기록이 합쳐지고, 로그인돼 있으면 계정에도 저장돼요.
      </p>
      {!link ? (
        <button type="button" className="btn primary" disabled={busy} onClick={() => void make()}>
          {busy ? '만드는 중이에요' : '링크 만들기'}
        </button>
      ) : (
        <>
          <input ref={box} readOnly value={link.url} aria-label="기록 링크" onFocus={(e) => e.currentTarget.select()} />
          <div className="backup">
            {'share' in navigator && (
              // Closing the share sheet rejects too, and needs no message.
              <button type="button" className="btn primary" onClick={() => void navigator.share({ title: '영어 연습장 기록', url: link.url }).catch(() => {})}>
                카카오톡 등으로 보내기
              </button>
            )}
            <button type="button" className="btn" onClick={() => void copy()}>
              링크 복사
            </button>
          </div>
        </>
      )}
      <p className="sub" role="status">
        {note || (link?.days ? `${link.days}일 동안 열 수 있어요. 링크를 가진 사람은 공부 기록을 볼 수 있으니 나에게만 보내세요.` : '이름이나 비밀번호는 들어가지 않아요.')}
      </p>
    </div>
  )
}

/** The page a link opens. `bring` merges and tells how much was new. */
export function LinkTake({ part, bring }: { part: string; bring: (p: Progress) => Joined }) {
  const { meta } = useAccount()
  const [data, setData] = useState<Progress | null>(null)
  const [done, setDone] = useState<Joined | null>(null)
  const [error, setError] = useState('')
  const seen = useRef('')

  const load = () => {
    setError('')
    void readLink(part).then((got) => {
      if (got === 'gone') setError(messageOf({ status: 404, body: { error: 'share_gone' } }))
      else if (got === 'offline') setError(messageOf({ status: 0, body: {} }))
      else {
        setData(got)
        // In a normal browser there is nothing to decide. Merging twice changes nothing.
        if (!IN_KAKAO) setDone(bring(got))
      }
    })
  }
  useEffect(() => {
    if (seen.current === part) return
    seen.current = part
    load()
  }, [part])

  if (error)
    return (
      <div className="qrtake">
        <h1>기록을 받지 못했어요</h1>
        <p role="alert">{error}</p>
        <button type="button" className="btn" onClick={load}>
          다시 시도
        </button>
      </div>
    )
  if (!data) return <p>기록을 받는 중이에요.</p>
  if (!done)
    return (
      <div className="qrtake">
        <h1>어디에 합칠까요?</h1>
        <p>
          지금은 카카오톡 안의 브라우저예요. 평소에 쓰는 크롬이나 삼성인터넷과 기록이 따로 저장돼요. 평소 브라우저에서 열어야 하던 공부에 합쳐져요.
        </p>
        <button type="button" className="btn primary" onClick={openOutside}>
          평소 브라우저에서 열기
        </button>
        <button type="button" className="btn" onClick={() => setDone(bring(data))}>
          {meta ? `여기서 ${meta.name} 계정에 합치기` : '여기에 합치기'}
        </button>
      </div>
    )
  return (
    <div className="qrtake">
      <h1>합쳤어요</h1>
      <p role="status">{joinedText(done)}.</p>
      {meta ? (
        <p>{meta.name} 계정에도 저장했어요. 다른 기기에서 로그인하면 똑같이 보여요.</p>
      ) : (
        <p>아직은 이 브라우저에만 있어요. 로그인하면 계정에 합쳐지고, 겹치는 기록은 한 번만 남아요.</p>
      )}
      {!meta && (
        <a className="btn primary" href="#/account">
          로그인해서 계정에 합치기
        </a>
      )}
      <a className={meta ? 'btn primary' : 'btn'} href="#/record">
        기록 보기
      </a>
    </div>
  )
}
