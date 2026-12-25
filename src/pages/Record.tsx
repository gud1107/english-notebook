import { useRef, useState } from 'react'
import { LESSONS } from '../data/grammar'
import { unitById, WORDS } from '../data/words'
import { accuracy, dayKey, emptyProgress, grammarDone, learnedCount, parseProgress, streak, type Progress } from '../lib/progress'
import { getProgress, update, useProgress } from '../lib/store'

const WEEKS = 5

/** Whole weeks, Sunday first, ending with the current one. */
function calendar(now: Date): Date[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - (WEEKS - 1) * 7)
  return Array.from({ length: WEEKS * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
}

export function Record() {
  const p = useProgress()
  const now = new Date()
  const acc = accuracy(p)
  const setting = (s: Partial<Progress['settings']>) => update((x) => ({ ...x, settings: { ...x.settings, ...s } }))

  return (
    <>
      <h1>내 기록</h1>
      <dl className="stats">
        <div>
          <dt>익힌 단어</dt>
          <dd>
            {learnedCount(p)}
            <small> / {WORDS.length}</small>
          </dd>
        </div>
        <div>
          <dt>끝낸 문법</dt>
          <dd>
            {grammarDone(p)}
            <small> / {LESSONS.length}</small>
          </dd>
        </div>
        <div>
          <dt>연속 공부</dt>
          <dd>
            {streak(p)}
            <small>일</small>
          </dd>
        </div>
        <div>
          <dt>단어 정답률</dt>
          <dd>
            {acc ?? '–'}
            {acc !== null && <small>%</small>}
          </dd>
        </div>
      </dl>

      <h2>출석 도장</h2>
      <p className="sub">하루 목표 {p.settings.goal}문제를 채우면 도장이 찍혀요. 숫자는 그날 푼 문제 수예요.</p>
      <div className="stamps">
        {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
          <span key={d} className="dow" aria-hidden="true">
            {d}
          </span>
        ))}
        {calendar(now).map((d) => {
          const key = dayKey(d.getTime())
          const n = p.days[key] ?? 0
          const today = key === dayKey(now.getTime())
          const label = `${d.getMonth() + 1}월 ${d.getDate()}일, ${n}문제`
          return (
            <div key={key} className={`day ${today ? 'is-today' : ''} ${d > now ? 'future' : ''}`} role="img" aria-label={label}>
              <span className="date">{d.getDate()}</span>
              {n > 0 && <span className={n >= p.settings.goal ? 'stamp full' : 'stamp'}>{n}</span>}
            </div>
          )
        })}
      </div>

      {p.tests.length > 0 && (
        <>
          <h2>최근 테스트</h2>
          <ul className="tests">
            {p.tests
              .slice(-5)
              .reverse()
              .map((t) => (
                <li key={t.at}>
                  <span>{unitById(t.unit)?.title ?? t.unit}</span>
                  <span className="sub">{new Date(t.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</span>
                  <b>
                    {t.score} / {t.total}
                  </b>
                </li>
              ))}
          </ul>
        </>
      )}

      <h2>설정</h2>
      <div className="settings">
        <label>
          하루 목표
          <select value={p.settings.goal} onChange={(e) => setting({ goal: Number(e.target.value) })}>
            {[...new Set([10, 20, 30, 50, p.settings.goal])]
              .sort((a, b) => a - b)
              .map((g) => (
                <option key={g} value={g}>
                  {g}문제
                </option>
              ))}
          </select>
        </label>
        <label>
          한글 발음 도움말 보기
          <input type="checkbox" checked={p.settings.pron} onChange={(e) => setting({ pron: e.target.checked })} />
        </label>
        <label>
          발음 자동으로 들려주기
          <input type="checkbox" checked={p.settings.sound} onChange={(e) => setting({ sound: e.target.checked })} />
        </label>
      </div>

      <Backup />
    </>
  )
}

function Backup() {
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(getProgress())], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `영어연습장-${dayKey(Date.now())}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('백업 파일을 저장했어요.')
  }

  const load = async (f: File) => {
    let data: Progress | null = null
    try {
      data = parseProgress(JSON.parse(await f.text()))
    } catch {
      /* not JSON: same message as below */
    }
    if (!data) return setMessage('영어 연습장 백업 파일이 아니에요. 다른 파일을 골라 주세요.')
    if (!window.confirm(`지금 기록을 백업 파일의 기록(익힌 단어 ${learnedCount(data)}개)으로 바꿀까요?`)) return
    const next = data
    update(() => next)
    setMessage('백업 파일의 기록을 불러왔어요.')
  }

  const reset = () => {
    if (!window.confirm('지금까지의 기록을 모두 지울까요? 되돌릴 수 없어요.')) return
    update((p) => ({ ...emptyProgress(), settings: p.settings }))
    setMessage('기록을 모두 지웠어요.')
  }

  return (
    <>
      <h2>기록 백업</h2>
      <p className="sub">
        기록은 지금 쓰는 기기의 브라우저에 저장돼요. 다른 기기로 옮기거나 브라우저 데이터를 지우기 전에는 백업 파일을 저장해 두세요.
      </p>
      <div className="backup">
        <button type="button" className="btn" onClick={save}>
          백업 파일 저장
        </button>
        <button type="button" className="btn" onClick={() => file.current?.click()}>
          백업 파일 불러오기
        </button>
        <button type="button" className="btn danger" onClick={reset}>
          기록 모두 지우기
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void load(f)
          }}
        />
      </div>
      <p role="status">{message}</p>
    </>
  )
}
