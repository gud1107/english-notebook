import { useEffect, useState } from 'react'
import { request } from '../lib/api'
import { IN_KAKAO, openOutside } from '../lib/inapp'

export const PROVIDER_NAMES: Record<string, string> = { google: '구글', kakao: '카카오', naver: '네이버', github: '깃허브' }

/** Buttons for the providers that are set up on the server; nothing before that. `link` adds one to the current account. */
export function Social({ link, except = [] }: { link?: boolean; except?: readonly string[] }) {
  const [list, setList] = useState<string[]>([])
  useEffect(() => {
    void request('GET', 'providers').then((r) => setList(Array.isArray(r.body.providers) ? r.body.providers : []))
  }, [])
  const open = list.filter((x) => PROVIDER_NAMES[x] && !except.includes(x))
  if (!open.length) return null
  return (
    <section className="social" aria-label={link ? '소셜 계정 연결' : '소셜 로그인'}>
      {open.map((x) => (
        <a key={x} className={`btn social-${x}`} href={`/api/oauth-start?provider=${x}&app=english${link ? '&link=1' : ''}`}>
          {PROVIDER_NAMES[x]}
          {link ? ' 연결하기' : '로 로그인'}
        </a>
      ))}
      {IN_KAKAO && open.includes('google') && (
        <p className="sub">
          구글은 카카오톡 안에서 로그인을 막아요.{' '}
          <button type="button" className="link" onClick={openOutside}>
            평소 브라우저에서 열기
          </button>
        </p>
      )}
    </section>
  )
}
