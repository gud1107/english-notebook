import { useCallback, useEffect, useState } from 'react'
import { messageOf, request } from '../lib/api'
import { board, standing, TIERS, tierOf, type Player } from '../lib/league'
import { OFFLINE } from '../lib/offline'
import { dayKey } from '../lib/progress'
import { useProgress } from '../lib/store'
import { syncNow, useAccount } from '../lib/sync'

interface Joined {
  joined: true
  nick: string
  week: string
  tier: number
  points: number
  players: Player[]
}
type Reply = Joined | { joined: false }

/** Days since Monday, counting today as it passes. */
const elapsed = (now: Date) => (((now.getDay() + 6) % 7) + (now.getHours() + now.getMinutes() / 60) / 24) / 7

export function League() {
  const p = useProgress()
  const { meta } = useAccount()
  const [remote, setRemote] = useState<Reply | null>(null)
  const [error, setError] = useState('')
  const name = meta?.name

  const load = useCallback(async (method: string, action: string, body?: unknown) => {
    const reply = await request(method, action, body)
    setError(reply.status === 200 ? '' : messageOf(reply))
    if (reply.status === 200) setRemote(reply.body as unknown as Reply)
  }, [])
  useEffect(() => {
    setRemote(null)
    // The server counts the points from the saved progress, so that has to arrive first.
    if (name) void syncNow().then(() => load('GET', 'league'))
  }, [name, load])

  const now = new Date()
  const mine = standing(p.days, dayKey(now.getTime()))
  const joined = !!name && remote?.joined ? remote : null
  const { week, tier, points } = joined ?? mine
  const players = board(joined?.players ?? [{ nick: '나', points, me: true }], week, tier, elapsed(now))
  const next = tierOf(points)
  const goal = TIERS[next + 1]

  return (
    <>
      <h1>{TIERS[tier].name} 리그</h1>
      <p className="lead">
        이번 주(월~일)에 푼 문제 수가 점수예요. 이번 주 점수로 다음 주 리그가 정해져요.
      </p>
      <p className="hint">
        지금 점수면 다음 주는 <b>{TIERS[next].name}</b> 리그예요.
        {goal && ` ${goal.from - points}문제를 더 풀면 ${goal.name} 리그로 가요.`}
      </p>
      <ol className="list ranks">
        {players.map((x, i) => (
          <li key={`${x.nick}-${i}`} className={x.me ? 'is-me' : undefined}>
            <b className="rank">{i + 1}</b>
            <span className="name">
              {x.nick} {x.me && joined && <span className="chip">나</span>}
              {x.computer && <span className="chip">컴퓨터</span>}
            </span>
            <b>{x.points}점</b>
          </li>
        ))}
      </ol>
      {!OFFLINE && <h2>다른 사람과 겨루기</h2>}
      {OFFLINE ? (
        <p>이 파일에서는 컴퓨터하고만 겨뤄요.</p>
      ) : !name ? (
        <p>
          지금은 컴퓨터하고만 겨루고 있어요. <a href="#/account">로그인</a>하면 참가한 다른 사람들과도 겨룰 수 있어요.
        </p>
      ) : joined ? (
        <>
          <p>
            <b>{joined.nick}</b>(으)로 참가하고 있어요. 다른 참가자에게는 별명과 점수만 보여요.
          </p>
          <button type="button" className="btn" onClick={() => void load('POST', 'league-leave', {})}>
            리그에서 나가기
          </button>
        </>
      ) : (
        remote && <Join onJoin={(nick) => void load('POST', 'league', { nick })} />
      )}
      <p className="warn" role="alert">
        {error}
      </p>
    </>
  )
}

function Join({ onJoin }: { onJoin: (nick: string) => void }) {
  const [nick, setNick] = useState('')
  return (
    <form
      className="account-form"
      onSubmit={(e) => {
        e.preventDefault()
        onJoin(nick)
      }}
    >
      <label>
        별명
        <span className="sub">참가하면 별명과 이번 주 점수가 다른 참가자에게 보여요. 실명이나 아이디는 쓰지 마세요.</span>
        <input value={nick} onChange={(e) => setNick(e.target.value)} minLength={2} maxLength={12} required autoComplete="off" />
      </label>
      <button type="submit" className="btn primary">
        이 별명으로 참가하기
      </button>
    </form>
  )
}
