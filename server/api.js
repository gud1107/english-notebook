// Account and progress API. Plain JavaScript with an injected `sql` tagged template,
// so the same code runs on Vercel with Neon and locally with PGlite.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createAlarms, createAlarmTables } from './alarms.js'
import { ApiError, json } from './http.js'
import { createLeague, createLeagueTable } from './league.js'
import { createSaves, createSaveTable } from './saves.js'
import { createShare, createShareTable } from './share.js'
import { SITES } from './sites.js'
import { createSocial, createSocialTables } from './social.js'

const scryptAsync = promisify(scrypt)
const COOKIE = '__Host-session'
const SESSION_DAYS = 180
const MAX_BODY = 400_000
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }

const NAME = /^[a-z0-9_]{3,20}$/
const sha = (s) => createHash('sha256').update(s).digest('hex')

const cookie = (token, days) => ({
  'set-cookie': `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${days * 86400}`,
})

async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await scryptAsync(password.normalize('NFKC'), salt, 32, COST)
  return `${salt.toString('base64')}:${key.toString('base64')}`
}

async function checkPassword(password, stored) {
  // Accounts made with a social sign-in have no password.
  if (!stored) return await hashPassword(password), false
  const [salt, key] = stored.split(':').map((x) => Buffer.from(x, 'base64'))
  return timingSafeEqual(await scryptAsync(password.normalize('NFKC'), salt, 32, COST), key)
}

async function readJson(req, max = MAX_BODY) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw new ApiError(415, 'bad_request')
  const text = await req.text()
  if (text.length > max) throw new ApiError(413, 'too_large')
  try {
    const body = JSON.parse(text)
    if (body && typeof body === 'object') return body
  } catch {
    /* handled below */
  }
  throw new ApiError(400, 'bad_request')
}

/** Browsers always send Origin on writes; other sites must not be able to use the cookie. */
function checkOrigin(req) {
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  // The other study sites forward their requests here, with their own address as the origin.
  if (origin && !Object.values(SITES).includes(origin) && !(URL.canParse(origin) && new URL(origin).host === host)) throw new ApiError(403, 'forbidden')
}

async function createTables(sql) {
  await sql`create table if not exists users (
    id serial primary key, name text not null unique, pass text not null, created_at timestamptz not null default now())`
  await sql`create table if not exists sessions (
    token text primary key, user_id int not null references users(id) on delete cascade, expires_at timestamptz not null)`
  await sql`create table if not exists progress (
    user_id int primary key references users(id) on delete cascade,
    data text, rev int not null default 0, updated_at timestamptz not null default now())`
  await sql`create table if not exists attempts (
    key text primary key, n int not null, reset_at timestamptz not null)`
  await createAlarmTables(sql)
  await createLeagueTable(sql)
  await createSaveTable(sql)
  await createShareTable(sql)
  await createSocialTables(sql)
}

/** @param sql tagged template @param deps how to book and send notifications, see alarms.js */
export function createApi(sql, deps) {
  let ready
  const init = () => {
    // Two cold starts can create the same table at once; the second try then finds it.
    ready ??= createTables(sql)
      .catch(() => createTables(sql))
      .catch((e) => {
        ready = undefined
        throw e
      })
    return ready
  }

  /** Allow `max` calls per key in each window. */
  async function limit(key, max, seconds) {
    const [row] = await sql`
      insert into attempts as a (key, n, reset_at) values (${sha(key)}, 1, now() + ${seconds}::int * interval '1 second')
      on conflict (key) do update set
        n = case when a.reset_at < now() then 1 else a.n + 1 end,
        reset_at = case when a.reset_at < now() then excluded.reset_at else a.reset_at end
      returning n`
    if (row.n > max) throw new ApiError(429, 'too_many')
  }

  async function startSession(userId) {
    const token = randomBytes(32).toString('base64url')
    await sql`delete from sessions where expires_at < now()`
    await sql`delete from attempts where reset_at < now()`
    await sql`insert into sessions (token, user_id, expires_at)
      values (${sha(token)}, ${userId}, now() + ${SESSION_DAYS}::int * interval '1 day')`
    return cookie(token, SESSION_DAYS)
  }

  const tokenOf = (req) =>
    (req.headers.get('cookie') ?? '')
      .split(/;\s*/)
      .find((c) => c.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1)

  async function currentUser(req) {
    const token = tokenOf(req)
    if (token) {
      const [user] = await sql`select u.id, u.name, u.pass from sessions s join users u on u.id = s.user_id
        where s.token = ${sha(token)} and s.expires_at > now()`
      if (user) return user
    }
    throw new ApiError(401, 'signed_out')
  }

  const credentials = async (req) => {
    const body = await readJson(req)
    const name = String(body.name ?? '').trim().toLowerCase()
    const password = String(body.password ?? '')
    if (!NAME.test(name)) throw new ApiError(400, 'bad_name')
    if (password.length < 8 || password.length > 100) throw new ApiError(400, 'bad_password')
    return { name, password, ip: req.headers.get('x-real-ip') ?? 'local' }
  }

  const routes = {
    async 'POST signup'(req) {
      const { name, password, ip } = await credentials(req)
      await limit(`signup:${ip}`, 10, 3600)
      const pass = await hashPassword(password)
      const [user] = await sql`with u as (
          insert into users (name, pass) values (${name}, ${pass}) on conflict (name) do nothing returning id)
        insert into progress (user_id) select id from u returning user_id as id`
      if (!user) throw new ApiError(409, 'name_taken')
      return json({ name }, 200, await startSession(user.id))
    },

    async 'POST login'(req) {
      const { name, password, ip } = await credentials(req)
      await limit(`login:${ip}`, 50, 900)
      await limit(`login:${ip}:${name}`, 10, 900)
      const [user] = await sql`select id, pass from users where name = ${name}`
      // Hash either way, so the response time does not reveal which names exist.
      const ok = user ? await checkPassword(password, user.pass) : (await hashPassword(password), false)
      if (!ok) throw new ApiError(401, 'wrong_login')
      return json({ name }, 200, await startSession(user.id))
    },

    async 'POST logout'(req) {
      const token = tokenOf(req)
      if (token) await sql`delete from sessions where token = ${sha(token)}`
      return json({ ok: true }, 200, cookie('', 0))
    },

    async 'POST remove'(req) {
      const user = await currentUser(req)
      await limit(`remove:${user.id}`, 10, 900)
      const { password, confirm } = await readJson(req)
      // Without a password, typing the account name shows that it is meant.
      const sure = user.pass ? await checkPassword(String(password ?? '').slice(0, 100), user.pass) : confirm === user.name
      if (!sure) throw new ApiError(403, 'wrong_password')
      await sql`delete from users where id = ${user.id}`
      return json({ ok: true }, 200, cookie('', 0))
    },

    async 'GET progress'(req) {
      const user = await currentUser(req)
      const [row] = await sql`select data, rev from progress where user_id = ${user.id}`
      return json({ name: user.name, rev: row.rev, data: row.data && JSON.parse(row.data) })
    },

    /** Saves only on top of the revision the device has seen; otherwise returns the newer copy to merge. */
    async 'PUT progress'(req) {
      const user = await currentUser(req)
      const { rev, data } = await readJson(req)
      if (!Number.isInteger(rev) || data?.v !== 1) throw new ApiError(400, 'bad_request')
      const [saved] = await sql`update progress set data = ${JSON.stringify(data)}, rev = rev + 1, updated_at = now()
        where user_id = ${user.id} and rev = ${rev} returning rev`
      if (saved) {
        await league.refresh(user.id, data)
        return json({ rev: saved.rev })
      }
      const [row] = await sql`select data, rev from progress where user_id = ${user.id}`
      return json({ rev: row.rev, data: row.data && JSON.parse(row.data) }, 409)
    },
  }

  const alarms = createAlarms(sql, deps, { currentUser, readJson, limit })
  const league = createLeague(sql, deps.now ?? Date.now, { currentUser, readJson, limit })
  const social = createSocial(sql, deps, { currentUser, startSession, limit })
  Object.assign(routes, alarms.routes, league.routes, createSaves(sql, { currentUser, readJson }), createShare(sql, { readJson, limit }), social)

  async function handle(req) {
    try {
      const action = new URL(req.url).pathname.split('/').pop()
      const key = `${req.method} ${action}`
      if (!Object.hasOwn(routes, key)) throw new ApiError(404, 'not_found')
      if (req.method !== 'GET') checkOrigin(req)
      await init()
      return await routes[key](req)
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.message }, e.status)
      console.error(e)
      return json({ error: 'server' }, 500)
    }
  }

  return {
    handle,
    async fireAlarm(message) {
      await init()
      return alarms.fire(message)
    },
  }
}
