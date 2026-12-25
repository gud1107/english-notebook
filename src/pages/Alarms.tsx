import { useEffect, useRef, useState, type FormEvent } from 'react'
import { EVERY_DAY, nextRing } from '../../server/schedule.js'
import { messageOf, request, type Reply } from '../lib/api'
import { disablePush, enablePush, pushState, pushSupport, type PushState } from '../lib/push'
import { useProgress } from '../lib/store'
import { useAccount } from '../lib/sync'

interface Alarm {
  id?: number
  time: string
  /** Bit 0 = Sunday … bit 6 = Saturday. 0 = ring once. */
  days: number
  tz: string
  onceAt?: string | null
  label: string
  kind: 'routine' | 'quiz'
  skipDone: boolean
  enabled: boolean
}

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토']
/** Shown Monday first, like most Korean alarm apps. */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const WEEKDAYS = 0b0111110
const WEEKEND = 0b1000001
const PRESETS = [
  { label: '매일', days: EVERY_DAY },
  { label: '평일', days: WEEKDAYS },
  { label: '주말', days: WEEKEND },
]

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
const newRoutine = (): Alarm => ({ time: '08:00', days: EVERY_DAY, tz: zone, label: '', kind: 'routine', skipDone: true, enabled: true })
const newQuiz = (): Alarm => ({ time: '20:00', days: WEEKDAYS, tz: zone, label: '', kind: 'quiz', skipDone: false, enabled: true })

function clock(time: string) {
  const [h, m] = time.split(':').map(Number)
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m).padStart(2, '0')}`
}

const daysText = (days: number) =>
  days === 0
    ? '한 번만'
    : (PRESETS.find((p) => p.days === days)?.label ??
      DAY_ORDER.filter((d) => days & (1 << d))
        .map((d) => DAY_NAMES[d])
        .join(' '))

function nextText(alarms: Alarm[]) {
  const now = Date.now()
  const at = Math.min(...alarms.filter((a) => a.enabled).map((a) => nextRing(a, now) ?? Infinity))
  if (!Number.isFinite(at)) return null
  const d = new Date(at)
  const today = new Date(now)
  const gap = Math.round((new Date(d).setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) / 86_400_000)
  const day = gap === 0 ? '오늘' : gap === 1 ? '내일' : `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY_NAMES[d.getDay()]}요일`
  return `${day} ${clock(`${d.getHours()}:${d.getMinutes()}`)}`
}

export function Alarms() {
  const { meta, status } = useAccount()
  return (
    <>
      <h1>알림</h1>
      <p className="lead">정한 요일과 시간에 휴대폰으로 퀴즈를 보내 드려요. 알림을 누르면 바로 풀 수 있고, 푼 결과는 진도에 저장돼요.</p>
      {pushSupport === 'install' && <InstallGuide />}
      {meta && status !== 'signed-out' ? (
        <SignedInAlarms key={meta.name} />
      ) : (
        <>
          <p>알림은 계정으로 보내기 때문에 먼저 로그인해야 해요.</p>
          <a className="btn primary" href="#/account">
            로그인하기
          </a>
        </>
      )}
    </>
  )
}

const InstallGuide = () => (
  <section className="notice">
    <p>
      <b>아이폰과 아이패드는 홈 화면에 추가해야 알림이 와요</b>
    </p>
    <ol>
      <li>사파리에서 이 페이지를 열고 공유 버튼을 눌러요.</li>
      <li>‘홈 화면에 추가’를 눌러요.</li>
      <li>홈 화면에 생긴 ‘영어 연습장’을 열어 로그인한 뒤, 이 화면에서 알림을 켜요.</li>
    </ol>
    <p className="sub">iOS 16.4 이상이 필요해요.</p>
  </section>
)

function SignedInAlarms() {
  const [alarms, setAlarms] = useState<Alarm[] | null>(null)
  const [editing, setEditing] = useState<Alarm | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = (r: Reply) => {
    if (r.status !== 200) return messageOf(r)
    setAlarms(r.body.alarms as Alarm[])
    return null
  }
  const send = async (action: string, body: unknown) => {
    setBusy(true)
    const problem = load(await request('POST', action, body))
    setBusy(false)
    return problem
  }
  const refresh = async () => setError(load(await request('GET', 'alarms')) ?? '')
  useEffect(() => {
    void refresh()
  }, [])

  const toggle = async (a: Alarm, enabled: boolean) => {
    // Move the switch at once and put it back if the server disagrees.
    setAlarms((list) => list && list.map((x) => (x.id === a.id ? { ...x, enabled } : x)))
    const problem = await send('alarm', { ...a, enabled })
    if (problem) setAlarms((list) => list && list.map((x) => (x.id === a.id ? a : x)))
    setError(problem ?? '')
  }

  const routine = alarms?.find((a) => a.kind === 'routine')
  const quizzes = alarms?.filter((a) => a.kind === 'quiz') ?? []
  const next = alarms && nextText(alarms)

  return (
    <>
      <Device />
      <p className="bad" role="alert">
        {error}
      </p>
      {!alarms && error && (
        <button type="button" className="btn" onClick={() => void refresh()}>
          다시 불러오기
        </button>
      )}
      {alarms && (
        <>
          <p className="next-ring">{next ? <>다음 알림은 <b>{next}</b>이에요.</> : '켜 둔 알림이 없어요.'}</p>

          <h2>매일 루틴</h2>
          <p className="sub">하루 한 번 10문제를 묶어서 풀어요. 틀린 단어와 복습할 단어가 먼저, <a href="#/purposes">고른 목적</a>의 단어가 더 자주 나와요.</p>
          {routine ? (
            <ul className="alarms">
              <AlarmRow alarm={routine} busy={busy} onEdit={setEditing} onToggle={toggle} />
            </ul>
          ) : (
            <button type="button" className="btn" onClick={() => setEditing(newRoutine())}>
              루틴 시간 정하기
            </button>
          )}

          <h2>내 알람</h2>
          <p className="sub">원하는 요일과 시간마다 단어 퀴즈를 한 문제씩 보내요.</p>
          {quizzes.length > 0 && (
            <ul className="alarms">
              {quizzes.map((a) => (
                <AlarmRow key={a.id} alarm={a} busy={busy} onEdit={setEditing} onToggle={toggle} />
              ))}
            </ul>
          )}
          <button type="button" className="btn" onClick={() => setEditing(newQuiz())}>
            알람 추가하기
          </button>
        </>
      )}
      {editing && (
        <AlarmForm
          alarm={editing}
          busy={busy}
          onClose={() => setEditing(null)}
          onSave={(a) => send('alarm', a)}
          onDelete={() => send('alarm-delete', { id: editing.id })}
        />
      )}
    </>
  )
}

function AlarmRow({ alarm, busy, onEdit, onToggle }: {
  alarm: Alarm
  busy: boolean
  onEdit: (a: Alarm) => void
  onToggle: (a: Alarm, on: boolean) => void
}) {
  const name = `${clock(alarm.time)} ${daysText(alarm.days)}`
  return (
    <li className={alarm.enabled ? undefined : 'is-off'}>
      <button type="button" className="alarm" aria-label={`${name} 알람 고치기`} onClick={() => onEdit(alarm)}>
        <span className="alarm-time">{clock(alarm.time)}</span>
        <span className="sub">
          {daysText(alarm.days)}
          {alarm.label && `, ${alarm.label}`}
          {alarm.tz !== zone && ` (${alarm.tz} 시간)`}
        </span>
      </button>
      <input
        type="checkbox"
        role="switch"
        className="switch"
        aria-label={`${name} 알람`}
        checked={alarm.enabled}
        disabled={busy}
        onChange={(e) => onToggle(alarm, e.target.checked)}
      />
    </li>
  )
}

function AlarmForm({ alarm, busy, onClose, onSave, onDelete }: {
  alarm: Alarm
  busy: boolean
  onClose: () => void
  onSave: (a: Alarm) => Promise<string | null>
  onDelete: () => Promise<string | null>
}) {
  const [draft, setDraft] = useState(alarm)
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const { goal } = useProgress().settings
  const set = (part: Partial<Alarm>) => setDraft({ ...draft, ...part })
  const isNew = alarm.id === undefined

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const finish = (problem: string | null) => (problem ? setError(problem) : onClose())
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    // Saving an alarm means wanting it, in the time zone the learner is in now.
    finish(await onSave({ ...draft, enabled: true, tz: zone }))
  }

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="alarm-title" onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id="alarm-title">{draft.kind === 'routine' ? '매일 루틴' : isNew ? '새 알람' : '알람 고치기'}</h2>
        <label>
          시간
          <input type="time" required value={draft.time} onChange={(e) => set({ time: e.target.value })} />
        </label>
        <fieldset>
          <legend>요일</legend>
          <div className="presets">
            {PRESETS.map((p) => (
              <button key={p.label} type="button" className="link" aria-pressed={draft.days === p.days} onClick={() => set({ days: p.days })}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="days">
            {DAY_ORDER.map((d) => (
              <label key={d}>
                <input type="checkbox" aria-label={`${DAY_NAMES[d]}요일`} checked={!!(draft.days & (1 << d))} onChange={() => set({ days: draft.days ^ (1 << d) })} />
                <span aria-hidden="true">{DAY_NAMES[d]}</span>
              </label>
            ))}
          </div>
          {draft.days === 0 && <p className="sub">요일을 고르지 않으면 다음 {clock(draft.time || '00:00')}에 한 번만 울려요.</p>}
        </fieldset>
        <label>
          이름 (선택)
          <input type="text" maxLength={30} placeholder="예: 출근길 단어" value={draft.label} onChange={(e) => set({ label: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={draft.skipDone} onChange={(e) => set({ skipDone: e.target.checked })} />
          오늘 목표({goal}문제)를 채운 날에는 보내지 않기
        </label>
        <p className="bad" role="alert">
          {error}
        </p>
        <div className="row">
          <button type="button" className="btn" onClick={onClose}>
            취소
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            저장
          </button>
        </div>
        {!isNew && (
          <button type="button" className="btn danger wide" disabled={busy} onClick={async () => finish(await onDelete())}>
            이 알람 지우기
          </button>
        )}
      </form>
    </dialog>
  )
}

/** Notifications are switched on per device, the alarms belong to the account. */
function Device() {
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({ ok: true, text: '' })
  useEffect(() => {
    void pushState().then(setState)
  }, [])

  if (pushSupport === 'install') return null
  if (pushSupport === 'none')
    return <p className="notice">이 브라우저는 알림을 받을 수 없어요. 카카오톡 같은 앱 안에서 열었다면 크롬이나 사파리로 다시 열어 주세요.</p>
  if (!state) return null

  const run = async (job: () => Promise<{ ok: boolean; text: string }>) => {
    setBusy(true)
    setNote({ ok: true, text: '' })
    setNote(await job())
    setState(await pushState())
    setBusy(false)
  }
  const turnOn = async () => {
    const problem = await enablePush()
    return { ok: !problem, text: problem ?? '' }
  }
  const turnOff = async () => {
    await disablePush()
    return { ok: true, text: '' }
  }
  const test = async () => {
    const r = await request('POST', 'push-test', {})
    if (r.status !== 200) return { ok: false, text: messageOf(r) }
    return r.body.sent
      ? { ok: true, text: '보냈어요. 몇 초 안에 알림이 와요. 오지 않으면 휴대폰 설정에서 브라우저 알림과 방해 금지 모드를 확인해 주세요.' }
      : { ok: false, text: '보내지 못했어요. 알림을 껐다가 다시 켜 주세요.' }
  }

  return (
    <section className="notice" aria-label="이 기기의 알림">
      {state === 'blocked' ? (
        <p>
          <b>이 기기에서 알림이 차단돼 있어요.</b> 주소창 왼쪽 아이콘이나 휴대폰 설정에서 이 사이트의 알림을 허용한 뒤 새로 고쳐 주세요.
        </p>
      ) : state === 'off' ? (
        <>
          <p>
            <b>이 기기는 아직 알림을 받지 않아요.</b> 알림을 받을 기기마다 한 번씩 켜 주세요.
          </p>
          <button type="button" className="btn primary" disabled={busy} onClick={() => void run(turnOn)}>
            이 기기에서 알림 받기
          </button>
        </>
      ) : (
        <>
          <p className="good">
            <b>이 기기로 알림을 받고 있어요.</b>
          </p>
          <div className="notice-actions">
            <button type="button" className="btn" disabled={busy} onClick={() => void run(test)}>
              시험 알림 보내기
            </button>
            <button type="button" className="link" disabled={busy} onClick={() => void run(turnOff)}>
              이 기기에서 끄기
            </button>
          </div>
        </>
      )}
      <p className={note.ok ? 'sub' : 'bad'} role="status">
        {note.text}
      </p>
    </section>
  )
}
