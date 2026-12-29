import { useEffect, useState, type FormEvent } from 'react'
import { joinedText } from '../components/LinkShare'
import { PROVIDER_NAMES, Social } from '../components/Social'
import { request } from '../lib/api'
import { deleteAccount, signIn, signOut, syncNow, useAccount } from '../lib/sync'

export function Account() {
  const { meta, status, notice } = useAccount()
  if (!meta)
    return (
      <>
        {notice && <p className="notice" role="status">{notice}</p>}
        <SignInForm />
      </>
    )
  return (
    <>
      {notice && <p className="notice" role="status">{notice}</p>}
      {status === 'signed-out' ? <SignInForm name={meta.name} unsaved={meta.dirty} /> : <SignedIn name={meta.name} />}
    </>
  )
}

export function SyncNote() {
  const { meta, status } = useAccount()
  if (!meta) return null
  if (status === 'signed-out')
    return (
      <p className="sync bad">
        로그인이 풀려서 이 기기에만 저장하고 있어요. <a href="#/account">다시 로그인하기</a>
      </p>
    )
  if (status === 'offline')
    return (
      <p className="sync">
        서버에 연결하지 못해 이 기기에만 저장했어요. 연결되면 자동으로 올려요.{' '}
        <button type="button" className="link" onClick={() => void syncNow()}>
          지금 다시 시도
        </button>
      </p>
    )
  return <p className="sync good">{status === 'saving' || meta.dirty ? '저장하는 중이에요' : '모든 기록이 계정에 저장됐어요'}</p>
}

function SignInForm({ name: known = '', unsaved = false }: { name?: string; unsaved?: boolean }) {
  const [kind, setKind] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState(known)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const signup = kind === 'signup'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const other = known && name.trim().toLowerCase() !== known
    if (other && unsaved && !window.confirm(`${known} 계정에 아직 올리지 못한 기록이 있어요. 다른 계정으로 들어가면 그 기록은 사라져요. 계속할까요?`))
      return
    setBusy(true)
    setError('')
    const problem = await signIn(kind, name, password)
    setBusy(false)
    if (problem) setError(problem)
    else window.location.hash = '#/account'
  }

  return (
    <>
      <h1>{signup ? '회원가입' : '로그인'}</h1>
      <p className="lead">로그인하면 휴대폰, 컴퓨터 어디서든 이어서 공부할 수 있어요. 이 브라우저에 쌓인 기록도 계정에 합쳐요. 겹치는 기록은 한 번만 남아요.</p>
      <Social />
      <form className="account-form" onSubmit={submit}>
        <label>
          아이디
          <input
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            minLength={3}
            maxLength={20}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {signup && <span className="sub">영어 소문자, 숫자, 밑줄(_)로 3~20자</span>}
        </label>
        <label>
          비밀번호
          <input
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete={signup ? 'new-password' : 'current-password'}
            required
            minLength={8}
            maxLength={100}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {signup && <span className="sub">8자 이상. 다른 사이트에서 쓰지 않는 비밀번호로 정해 주세요.</span>}
        </label>
        <label className="check">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          비밀번호 보기
        </label>
        {signup && (
          <p className="hint">이메일을 받지 않아서 비밀번호를 잊으면 되찾을 수 없어요. 아이디와 비밀번호를 꼭 적어 두세요.</p>
        )}
        <p className="bad" role="alert">
          {error}
        </p>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? '잠시만 기다려 주세요' : signup ? '가입하고 시작하기' : '로그인'}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setKind(signup ? 'login' : 'signup')
            setError('')
          }}
        >
          {signup ? '이미 계정이 있어요' : '처음이에요. 회원가입하기'}
        </button>
      </form>
    </>
  )
}

function SignedIn({ name }: { name: string }) {
  const { joined, notice } = useAccount()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [me, setMe] = useState<{ password: boolean; social: string[] } | null>(null)
  useEffect(() => {
    void request('GET', 'me').then((r) => r.status === 200 && setMe({ password: !!r.body.password, social: r.body.social as string[] }))
  }, [name, notice])
  const noPassword = me?.password === false

  const leave = async () => {
    setBusy(true)
    if (!(await signOut()) && window.confirm('아직 계정에 올리지 못한 기록이 있어요. 지금 로그아웃하면 그 기록은 사라져요. 그래도 로그아웃할까요?'))
      await signOut(true)
    setBusy(false)
  }
  const remove = async (e: FormEvent) => {
    e.preventDefault()
    if (!window.confirm('계정과 서버에 저장된 기록을 지울까요? 되돌릴 수 없어요.')) return
    setBusy(true)
    setError((await deleteAccount(noPassword ? { confirm: password.trim() } : { password })) ?? '')
    setBusy(false)
  }

  return (
    <>
      <h1>{name}님의 계정</h1>
      <SyncNote />
      {joined && (
        <p className="notice" role="status">
          이 브라우저의 기록을 계정에 합쳤어요. {joinedText(joined)}.
        </p>
      )}
      <p className="lead">
        다른 기기에서도 {noPassword ? '같은 소셜 계정으로' : '같은 아이디로'} 로그인하면 이어서 공부할 수 있어요. 코딩테스트, 하루 한 생각, 면접 연습 사이트에서도 이 계정을 그대로 써요.
      </p>
      {me && me.social.length > 0 && <p className="sub">연결된 소셜 계정: {me.social.map((x) => PROVIDER_NAMES[x] ?? x).join(', ')}</p>}
      {me && <Social link except={me.social} />}
      <button type="button" className="btn" disabled={busy} onClick={() => void leave()}>
        로그아웃
      </button>
      <p className="sub">로그아웃하면 이 기기에서는 기록이 지워지고, 계정에는 그대로 남아요.</p>

      <h2>계정 삭제</h2>
      <form className="account-form" onSubmit={remove}>
        <input type="text" name="username" autoComplete="username" value={name} readOnly hidden />
        <label>
          {noPassword ? `확인을 위해 계정 이름 ${name} 을(를) 적어 주세요` : '비밀번호 확인'}
          <input type={noPassword ? 'text' : 'password'} autoComplete={noPassword ? 'off' : 'current-password'} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <p className="bad" role="alert">
          {error}
        </p>
        <button type="submit" className="btn danger" disabled={busy}>
          계정 삭제하기
        </button>
      </form>
    </>
  )
}
