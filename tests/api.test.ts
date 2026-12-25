// @ts-nocheck
import { beforeEach, describe, expect, it } from 'vitest'
import { createApi } from '../server/api.js'
import { localSql } from '../server/dev.js'

let api
const call = async (method, action, { body, cookie, ip = '1.1.1.1', origin = 'https://site.test' } = {}) => {
  const res = await api(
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
  api = createApi(await localSql())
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
