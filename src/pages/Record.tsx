import { useRef, useState } from 'react'
import { LEVELS } from '../data/levels'
import { LESSONS } from '../data/grammar'
import { unitById, WORDS } from '../data/words'
import {
  accuracy, dayKey, emptyProgress, grammarDone, learnedCount, parseProgress, setSettings, streak, vocabulary, type Progress, type Settings,
} from '../lib/progress'
import { Scope } from '../components/Scope'
import { Transfer } from '../components/Transfer'
import { Bar } from '../components/ui'
import { OFFLINE } from '../lib/offline'
import type { RecordKind } from '../lib/scope.js'
import { getProgress, update, useProgress } from '../lib/store'
import { useAccount } from '../lib/sync'

const WEEKS = 5

/** Whole weeks, Sunday first, ending with the current one. */
function calendar(now: Date): Date[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - (WEEKS - 1) * 7)
  return Array.from({ length: WEEKS * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
}

/** What is kept and since when. Changes to Progress belong here too. */
function kindsOf(p: Progress): RecordKind[] {
  const seen = Object.values(p.words)
  const saved = Object.values(p.stars).filter((t) => t > 0)
  const other = [p.sentences, p.sounds, ...Object.values(p.grammar)].reduce((n, x) => n + Object.keys(x).length, 0)
  const days = Object.keys(p.days)
  return [
    { name: '공부한 날', count: `${days.length}일`, times: days, keep: '날마다 몇 문제를 풀었는지' },
    { name: '단어', count: `${seen.length}개`, times: seen.map((w) => w.last), keep: '단어마다 맞힌 횟수와 틀린 횟수, 마지막으로 푼 날, 다음 복습 날' },
    { name: '문장·문법·발음', count: `${other}개`, keep: '문장과 발음은 맞고 틀린 횟수, 문법은 문제마다 마지막 결과' },
    { name: '단원 테스트', count: `${p.tests.length}번`, times: p.tests.map((t) => t.at), keep: '볼 때마다 점수. 최근 100번까지 남아요' },
    { name: '내 단어장', count: `${saved.length}개`, times: saved, keep: '저장한 단어와 문장. 빼기 전에는 계속 남아요' },
    { name: '보상', count: `${Object.keys(p.got).length}개`, times: Object.values(p.got), keep: '받은 도전 과제와 산 꾸미기' },
  ]
}

export function Record() {
  const p = useProgress()
  const now = new Date()
  const acc = accuracy(p)
  const { meta, status } = useAccount()
  const setting = (s: Partial<Settings>) => update((x) => setSettings(x, s))

  return (
    <>
      <h1>내 기록</h1>
      <Scope
        kinds={kindsOf(p)} place={{ online: !OFFLINE, name: meta?.name ?? '', status: status === 'idle' && meta?.dirty ? 'saving' : status }}
        button="btn" login={() => (location.hash = '#/account')} move={() => document.querySelector('#transfer')?.scrollIntoView()}
        never="말한 목소리와 직접 쓴 답. 맞았는지 틀렸는지만 남아요."
      />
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

      <Transfer />

      <Vocabulary />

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
          난이도
          <select value={p.settings.level} onChange={(e) => setting({ level: Number(e.target.value) })}>
            {LEVELS.map((l) => (
              <option key={l.n} value={l.n}>
                레벨 {l.n} {l.name}
              </option>
            ))}
          </select>
        </label>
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
          <input type="checkbox" role="switch" className="switch" checked={p.settings.pron} onChange={(e) => setting({ pron: e.target.checked })} />
        </label>
        <label>
          발음 자동으로 들려주기
          <input type="checkbox" role="switch" className="switch" checked={p.settings.sound} onChange={(e) => setting({ sound: e.target.checked })} />
        </label>
        <label>
          단어 문제를 말로 답하기
          <input type="checkbox" role="switch" className="switch" checked={p.settings.voice} onChange={(e) => setting({ voice: e.target.checked })} />
        </label>
        <label>
          정답·오답 효과음과 진동
          <input type="checkbox" role="switch" className="switch" checked={p.settings.fx} onChange={(e) => setting({ fx: e.target.checked })} />
        </label>
      </div>

      <Backup />
    </>
  )
}

function Vocabulary() {
  const { shares, grade } = vocabulary(useProgress())
  const next = LEVELS[grade]
  const missing = next && Math.ceil(shares[grade].total / 2) - shares[grade].learned
  return (
    <>
      <h2>어휘 등급</h2>
      <p>
        {grade > 0 ? (
          <>
            지금 어휘 등급은 <b>{LEVELS[grade - 1].cefr}</b> 정도예요.
          </>
        ) : (
          '아직 등급을 정하기에는 익힌 단어가 적어요.'
        )}
        {next && ` 레벨 ${next.n} 단어를 ${missing}개 더 익히면 ${next.cefr} 등급이 돼요.`}
      </p>
      <ul className="vocab panel">
        {LEVELS.map((l, i) => (
          <li key={l.n}>
            <span>
              <b>{l.cefr}</b> <span className="sub">레벨 {l.n}</span>
            </span>
            <Bar value={(shares[i].learned / shares[i].total) * 100} label={`${l.cefr} 단어`} />
            <span className="sub">
              {shares[i].learned} / {shares[i].total}
            </span>
          </li>
        ))}
      </ul>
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
      <h2>파일로 백업</h2>
      <p className="sub">
        {OFFLINE
          ? '기록을 파일로 보관하고 싶을 때 쓰세요. 웹사이트에서 저장한 백업 파일도 불러올 수 있어요.'
          : '로그인하면 기록이 계정에 자동으로 저장돼요. 파일로도 따로 보관하고 싶을 때 쓰세요. 로그인한 상태에서 기록을 지우면 계정의 기록도 지워져요.'}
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
