// @ts-nocheck
import { beforeEach, describe, expect, it } from 'vitest'
import { createApi } from '../server/api.js'
import { localSql } from '../server/dev.js'

let api, booked, pushed, clock
const call = async (method, action, { body, cookie, ip = '1.1.1.1', origin = 'https://site.test' } = {}) => {
  const res = await api.handle(
    new Request(`https://site.test/api/${action}`, {
      method,
      headers: {
        host: 'site.test', 'x-real-ip': ip, origin,
        ...(body && { 'content-type': 'application/json' }),
        ...(cookie && { cookie }),
      },
      body: body && JSON.stringify(body),
    }),
  )
  return { status: res.status, body: await res.json(), setCookie: res.headers.get('set-cookie'), cookie: res.headers.get('set-cookie')?.split(';')[0] }
}
const ann = { name: 'Ann_1', password: 'correct horse' }
const data = (x) => ({ v: 1, words: { x }, days: {} })

beforeEach(async () => {
  booked = []
  pushed = []
  clock = Date.UTC(2026, 0, 5, 0, 0) // Monday 09:00 in Seoul
  api = createApi(await localSql(), {
    now: () => clock,
    enqueue: async (m) => void booked.push(m),
    push: async (d, payload) => (pushed.push({ to: d.endpoint, ...JSON.parse(payload) }), d.endpoint.includes('gone') ? 410 : 201),
  })
}, 30_000)

describe('accounts', () => {
  it('signs up, hides the cookie from scripts, and rejects a taken name', async () => {
    const r = await call('POST', 'signup', { body: ann })
    expect(r).toMatchObject({ status: 200, body: { name: 'ann_1' } })
    expect(r.setCookie).toMatch(/HttpOnly; Secure; SameSite=Strict/)
    expect(await call('POST', 'signup', { body: { ...ann, name: 'ANN_1' } })).toMatchObject({ status: 409, body: { error: 'name_taken' } })
  }, 30_000)

  it('validates names and passwords', async () => {
    for (const [name, password, error] of [['a', 'longenough', 'bad_name'], ['한글이름', 'longenough', 'bad_name'], ['okay', 'short', 'bad_password']])
      expect(await call('POST', 'signup', { body: { name, password } })).toMatchObject({ status: 400, body: { error } })
  }, 30_000)

  it('gives the same answer for a wrong password and an unknown name', async () => {
    await call('POST', 'signup', { body: ann })
    const a = await call('POST', 'login', { body: { ...ann, password: 'wrong password' } })
    const b = await call('POST', 'login', { body: { ...ann, name: 'nobody' } })
    expect([a.status, a.body]).toEqual([401, { error: 'wrong_login' }])
    expect([b.status, b.body]).toEqual([a.status, a.body])
  }, 30_000)

  it('stops password guessing', async () => {
    await call('POST', 'signup', { body: ann })
    let last
    for (let i = 0; i < 11; i++) last = await call('POST', 'login', { body: { ...ann, password: 'wrong password' } })
    expect(last.status).toBe(429)
    expect((await call('POST', 'login', { body: ann, ip: '2.2.2.2' })).status).toBe(200)
  }, 60_000)

  it('blocks writes from other sites', async () => {
    expect((await call('POST', 'signup', { body: ann, origin: 'https://evil.test' })).status).toBe(403)
  }, 30_000)

  it('ends the session on logout and deletes everything with the account', async () => {
    const { cookie } = await call('POST', 'signup', { body: ann })
    await call('POST', 'logout', { cookie })
    expect((await call('GET', 'progress', { cookie })).status).toBe(401)
    const again = await call('POST', 'login', { body: ann })
    expect((await call('POST', 'remove', { cookie: again.cookie, body: { password: 'nope nope' } })).status).toBe(403)
    expect((await call('POST', 'remove', { cookie: again.cookie, body: { password: ann.password } })).status).toBe(200)
    expect((await call('GET', 'progress', { cookie: again.cookie })).status).toBe(401)
    expect((await call('POST', 'login', { body: ann })).status).toBe(401)
  }, 30_000)
})

describe('progress', () => {
  it('stores per user and refuses to overwrite a newer copy', async () => {
    const a = (await call('POST', 'signup', { body: ann })).cookie
    const b = (await call('POST', 'signup', { body: { ...ann, name: 'bob' } })).cookie
    expect((await call('GET', 'progress', { cookie: a })).body).toEqual({ name: 'ann_1', rev: 0, data: null })
    expect(await call('PUT', 'progress', { cookie: a, body: { rev: 0, data: data(1) } })).toMatchObject({ status: 200, body: { rev: 1 } })
    expect(await call('PUT', 'progress', { cookie: a, body: { rev: 0, data: data(2) } })).toMatchObject({ status: 409, body: { rev: 1, data: data(1) } })
    expect((await call('GET', 'progress', { cookie: b })).body.data).toBeNull()
    expect((await call('GET', 'progress')).status).toBe(401)
  }, 30_000)

  it('rejects unknown or oversized data', async () => {
    const { cookie } = await call('POST', 'signup', { body: ann })
    expect((await call('PUT', 'progress', { cookie, body: { rev: 0, data: { v: 9 } } })).status).toBe(400)
    expect((await call('PUT', 'progress', { cookie, body: { rev: 0, data: data('x'.repeat(500_000)) } })).status).toBe(413)
  }, 30_000)
})

describe('alarms', () => {
  const HOUR = 3_600_000
  const daily = { time: '20:30', days: 127, tz: 'Asia/Seoul', kind: 'quiz', skipDone: false, label: '' }
  const device = (n) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, keys: { p256dh: 'p', auth: 'a' } })
  let cookie
  const save = (body) => call('POST', 'alarm', { cookie, body })
  beforeEach(async () => {
    cookie = (await call('POST', 'signup', { body: ann })).cookie
    await call('POST', 'subscribe', { cookie, body: device('phone') })
  }, 30_000)

  it('books the exact minute in the learner\'s time zone', async () => {
    const r = await save(daily)
    expect(r.body.alarms).toMatchObject([{ time: '20:30', days: 127, enabled: true }])
    expect(booked.map((b) => new Date(b.at).toISOString())).toEqual(['2026-01-05T11:30:00.000Z', '2026-01-06T11:30:00.000Z'])
  })

  it('rings once per booking and opens a quiz', async () => {
    await save(daily)
    clock = booked[0].at
    expect(await api.fireAlarm(booked[0])).toBe('sent to 1')
    expect(await api.fireAlarm(booked[0])).toBe('duplicate')
    expect(pushed).toHaveLength(1)
    expect(pushed[0].url).toMatch(/^\/#\/quiz\/\w+$/)
    clock = booked[1].at
    expect(await api.fireAlarm(booked[1])).toBe('sent to 1')
  })

  it('ignores bookings of changed, switched-off and deleted alarms', async () => {
    const { id } = (await save(daily)).body.alarms[0]
    const old = booked[0]
    clock = old.at
    await save({ ...daily, id, time: '21:00' })
    expect(await api.fireAlarm(old)).toBe('outdated')
    await save({ ...daily, id, enabled: false })
    expect(await api.fireAlarm(old)).toBe('outdated')
    await call('POST', 'alarm-delete', { cookie, body: { id } })
    expect(await api.fireAlarm(old)).toBe('outdated')
    expect(pushed).toEqual([])
  })

  it('switches a one-time alarm off after it rang', async () => {
    await save({ ...daily, days: 0, time: '08:00' })
    expect(booked.map((b) => new Date(b.at).toISOString())).toEqual(['2026-01-05T23:00:00.000Z'])
    clock = booked[0].at
    expect(await api.fireAlarm(booked[0])).toBe('sent to 1')
    expect((await call('GET', 'alarms', { cookie })).body.alarms[0].enabled).toBe(false)
  })

  it('stays quiet after the goal when asked to', async () => {
    await save({ ...daily, skipDone: true })
    const p = { v: 1, words: {}, days: { '2026-01-05': 20 }, settings: { goal: 20 } }
    await call('PUT', 'progress', { cookie, body: { rev: 0, data: p } })
    clock = booked[0].at
    expect(await api.fireAlarm(booked[0])).toBe('goal reached')
    clock = booked[1].at
    expect(await api.fireAlarm(booked[1])).toBe('sent to 1')
  })

  it('asks missed words first', async () => {
    const p = { v: 1, words: { umbrella: { level: 1, miss: true }, dog: { level: 3, due: 1 } }, days: {} }
    await call('PUT', 'progress', { cookie, body: { rev: 0, data: p } })
    await call('POST', 'push-test', { cookie, body: {} })
    expect(pushed[0]).toMatchObject({ title: '"우산" 영어로 뭘까요?', url: '/#/quiz/umbrella' })
  })

  it('forgets devices that are gone and follows the signed-in user', async () => {
    await call('POST', 'subscribe', { cookie, body: device('gone') })
    expect((await call('POST', 'push-test', { cookie, body: {} })).body).toEqual({ sent: 1 })
    pushed = []
    await call('POST', 'push-test', { cookie, body: {} })
    expect(pushed).toHaveLength(1)
    const bob = (await call('POST', 'signup', { body: { ...ann, name: 'bob' } })).cookie
    await call('POST', 'subscribe', { cookie: bob, body: device('phone') })
    expect((await call('POST', 'push-test', { cookie, body: {} })).body).toEqual({ sent: 0 })
  })

  it('re-books daily, but not more often than hourly', async () => {
    await save(daily)
    booked = []
    expect((await call('GET', 'plan-alarms')).body).toEqual({ booked: 2 })
    expect((await call('GET', 'plan-alarms')).body).toEqual({ skipped: true })
    clock += 24 * HOUR
    expect((await call('GET', 'plan-alarms')).body).toEqual({ booked: 2 })
  })

  it('rejects bad input, other people\'s alarms and unknown push servers', async () => {
    for (const bad of [{ time: '25:00' }, { days: 128 }, { tz: 'Mars/Base' }, { kind: 'x' }]) expect((await save({ ...daily, ...bad })).status).toBe(400)
    const { id } = (await save(daily)).body.alarms[0]
    const bob = (await call('POST', 'signup', { body: { ...ann, name: 'bob' } })).cookie
    expect((await call('POST', 'alarm', { cookie: bob, body: { ...daily, id } })).status).toBe(404)
    await call('POST', 'alarm-delete', { cookie: bob, body: { id } })
    expect((await call('GET', 'alarms', { cookie })).body.alarms).toHaveLength(1)
    for (const endpoint of ['http://fcm.googleapis.com/x', 'https://169.254.169.254/x', 'https://fcm.googleapis.com.evil.test/x', 5])
      expect((await call('POST', 'subscribe', { cookie, body: { ...device('x'), endpoint } })).status).toBe(400)
    for (let i = 1; i < 20; i++) await save(daily)
    expect((await save(daily)).body.error).toBe('too_many_alarms')
  }, 30_000)
})

describe('league', () => {
  const join = async (name, nick, days) => {
    const { cookie } = await call('POST', 'signup', { body: { name, password: 'correct horse' } })
    await call('PUT', 'progress', { cookie, body: { rev: 0, data: { v: 1, words: {}, days } } })
    return { cookie, reply: nick && (await call('POST', 'league', { cookie, body: { nick } })) }
  }

  it('shows nickname and points of people who joined, and nothing else', async () => {
    const a = await join('ann_1', '연필 왕', { '2026-01-05': 12 })
    const b = await join('bob_1', 'Bob', { '2026-01-05': 30 })
    await join('cat_1', '', { '2026-01-05': 99 })
    expect(b.reply.body).toEqual({
      joined: true, nick: 'Bob', week: '2026-01-05', tier: 0, points: 30,
      players: [{ nick: 'Bob', points: 30, me: true }, { nick: '연필 왕', points: 12 }],
    })
    // Points follow the saved progress without joining again.
    await call('PUT', 'progress', { cookie: a.cookie, body: { rev: 1, data: { v: 1, words: {}, days: { '2026-01-05': 40 } } } })
    expect((await call('GET', 'league', { cookie: b.cookie })).body.players[1]).toEqual({ nick: '연필 왕', points: 40 })
  }, 30_000)

  it('keeps leagues apart and forgets people who leave or delete the account', async () => {
    const a = await join('ann_1', 'Ann', { '2025-12-30': 200 })
    const b = await join('bob_1', 'Bob', {})
    expect(a.reply.body).toMatchObject({ tier: 2, players: [{ nick: 'Ann' }] })
    expect(b.reply.body.players).toHaveLength(1)
    expect((await call('POST', 'league-leave', { cookie: a.cookie, body: {} })).body).toEqual({ joined: false })
    expect((await call('GET', 'league', { cookie: a.cookie })).body).toEqual({ joined: false })
    await call('POST', 'remove', { cookie: b.cookie, body: { password: 'correct horse' } })
    expect((await call('GET', 'league', { cookie: b.cookie })).status).toBe(401)
  }, 30_000)

  it('checks nicknames and needs an account', async () => {
    const { cookie } = await join('ann_1', '', {})
    for (const nick of ['a', 'x'.repeat(13), '<b>hi</b>', 'a  b', '', null]) expect((await call('POST', 'league', { cookie, body: { nick } })).body, nick).toEqual({ error: 'bad_nick' })
    expect((await call('POST', 'league', { body: { nick: 'Ann' } })).status).toBe(401)
  }, 30_000)
})
