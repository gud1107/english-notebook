// Study alarms: stores them, books each ring in the queue, and sends the notification.
import { generateVAPIDKeys, sendNotification } from 'web-push'
import { wordGroups } from '../src/lib/pick.js'
import { ApiError, json } from './http.js'
import { nextClock, ringTimes, validZone } from './schedule.js'

const HOUR = 3_600_000
/** Booked this far ahead. The daily check runs every 24 h, so one missed check does no harm. */
const HORIZON = 50 * HOUR
const MAX_ALARMS = 20
const MAX_DEVICES = 10

/** Only real push services, because the server sends requests to these addresses. */
const PUSH_HOSTS = /^(fcm\.googleapis\.com|jmt17\.google\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/

export async function createAlarmTables(sql) {
  await sql`create table if not exists config (key text primary key, value text not null)`
  await sql`create table if not exists devices (
    endpoint text primary key, user_id int not null references users(id) on delete cascade,
    p256dh text not null, auth text not null, created_at timestamptz not null default now())`
  await sql`create table if not exists alarms (
    id serial primary key, user_id int not null references users(id) on delete cascade,
    time text not null, days int not null, tz text not null, once_at timestamptz,
    label text not null default '', kind text not null, skip_done boolean not null, enabled boolean not null,
    last_at timestamptz)`
}

const toClient = (a) => ({
  id: a.id, time: a.time, days: a.days, tz: a.tz, onceAt: a.once_at && new Date(a.once_at).toISOString(),
  label: a.label, kind: a.kind, skipDone: a.skip_done, enabled: a.enabled,
})
const timing = (a) => ({ time: a.time, days: a.days, tz: a.tz, onceAt: a.once_at })

const pickOne = (list) => list[Math.floor(Math.random() * list.length)]

const localDay = (at, tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, dateStyle: 'short' }).format(at)

/** Null when the learner asked not to be reminded after reaching the goal. */
export function buildMessage(alarm, progress, now) {
  const done = progress?.days?.[localDay(now, alarm.tz)] ?? 0
  const goal = progress?.settings?.goal ?? 20
  if (alarm.skip_done && done >= goal) return null
  if (alarm.kind === 'routine')
    return {
      title: alarm.label || '오늘의 루틴을 할 시간이에요',
      body: `10문제만 풀어요. 오늘은 ${goal}문제 중 ${done}문제를 했어요.`,
      url: '/#/routine',
    }
  const word = pickOne(wordGroups(progress, now).find((g) => g.length))
  return {
    title: `"${word.ko}" 영어로 뭘까요?`,
    body: alarm.label ? `${alarm.label}: 눌러서 답해 보세요` : '눌러서 답해 보세요',
    url: `/#/quiz/${encodeURIComponent(word.en)}`,
  }
}

/**
 * @param sql tagged template
 * @param deps `enqueue(message, delaySeconds, key)`, `push(device, payload, vapid)`, `now()`, `site`
 */
export function createAlarms(sql, { enqueue, push = sendPush, now = Date.now, site = 'https://example.com' }, { currentUser, readJson, limit }) {
  async function vapid() {
    let rows = await sql`select value from config where key = 'vapid'`
    if (!rows.length) {
      // Whichever request comes first decides the key; everyone then reads the stored one.
      await sql`insert into config (key, value) values ('vapid', ${JSON.stringify(generateVAPIDKeys())}) on conflict (key) do nothing`
      rows = await sql`select value from config where key = 'vapid'`
    }
    return { subject: site, ...JSON.parse(rows[0].value) }
  }

  async function book(alarms) {
    const from = now()
    const rings = alarms.filter((a) => a.enabled).flatMap((a) => ringTimes(timing(a), from, from + HORIZON).map((at) => ({ id: a.id, at })))
    for (let i = 0; i < rings.length; i += 20)
      await Promise.all(rings.slice(i, i + 20).map((r) => enqueue(r, Math.ceil((r.at - from) / 1000), `${r.id}:${r.at}`)))
    return rings.length
  }

  const list = async (user) =>
    (await sql`select * from alarms where user_id = ${user.id} order by time, id`).map(toClient)

  const progressOf = async (userId) => {
    const [row] = await sql`select data from progress where user_id = ${userId}`
    return row?.data ? JSON.parse(row.data) : null
  }

  /** Returns how many devices took it. Devices that no longer exist are forgotten. */
  async function deliver(userId, message) {
    const devices = await sql`select endpoint, p256dh, auth from devices where user_id = ${userId}`
    const keys = devices.length ? await vapid() : null
    const results = await Promise.all(
      devices.map(async (d) => {
        for (let attempt = 0; attempt < 2; attempt++) {
          const status = await push(d, JSON.stringify(message), keys)
          if (status === 404 || status === 410) {
            await sql`delete from devices where endpoint = ${d.endpoint}`
            return false
          }
          if (status < 300) return true
          console.error('push failed', new URL(d.endpoint).host, status)
          await new Promise((r) => setTimeout(r, 1000))
        }
        return false
      }),
    )
    return results.filter(Boolean).length
  }

  const routes = {
    async 'GET push-key'() {
      return json({ key: (await vapid()).publicKey })
    },

    async 'POST subscribe'(req) {
      const user = await currentUser(req)
      const { endpoint, keys } = await readJson(req)
      const url = URL.canParse(endpoint) ? new URL(endpoint) : null
      if (url?.protocol !== 'https:' || !PUSH_HOSTS.test(url.host) || endpoint.length > 1000) throw new ApiError(400, 'bad_request')
      if (![keys?.p256dh, keys?.auth].every((k) => typeof k === 'string' && k.length < 200)) throw new ApiError(400, 'bad_request')
      // A shared device belongs to whoever is signed in now.
      await sql`insert into devices (endpoint, user_id, p256dh, auth) values (${endpoint}, ${user.id}, ${keys.p256dh}, ${keys.auth})
        on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`
      await sql`delete from devices where user_id = ${user.id} and endpoint not in (
        select endpoint from devices where user_id = ${user.id} order by created_at desc limit ${MAX_DEVICES}::int)`
      await book(await sql`select * from alarms where user_id = ${user.id}`)
      return json({ ok: true })
    },

    async 'POST unsubscribe'(req) {
      const user = await currentUser(req)
      const { endpoint } = await readJson(req)
      await sql`delete from devices where endpoint = ${String(endpoint)} and user_id = ${user.id}`
      return json({ ok: true })
    },

    async 'POST push-test'(req) {
      const user = await currentUser(req)
      await limit(`push-test:${user.id}`, 20, 3600)
      const alarm = { tz: 'Asia/Seoul', kind: 'quiz', skip_done: false, label: '시험 알림' }
      const sent = await deliver(user.id, buildMessage(alarm, await progressOf(user.id), now()))
      return json({ sent })
    },

    async 'GET alarms'(req) {
      return json({ alarms: await list(await currentUser(req)) })
    },

    /** Create (no id) or replace an alarm. */
    async 'POST alarm'(req) {
      const user = await currentUser(req)
      await limit(`alarm:${user.id}`, 200, 3600)
      const b = await readJson(req)
      const ok =
        /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) && Number.isInteger(b.days) && b.days >= 0 && b.days <= 127 &&
        typeof b.tz === 'string' && b.tz.length < 60 && validZone(b.tz) && ['quiz', 'routine'].includes(b.kind)
      if (!ok) throw new ApiError(400, 'bad_request')
      const label = String(b.label ?? '').trim().slice(0, 30)
      const onceAt = b.days === 0 ? new Date(nextClock(b.time, b.tz, now())).toISOString() : null
      const skip = !!b.skipDone
      const enabled = b.enabled !== false
      let saved
      if (b.id === undefined) {
        const [{ n }] = await sql`select count(*)::int as n from alarms where user_id = ${user.id}`
        if (n >= MAX_ALARMS) throw new ApiError(400, 'too_many_alarms')
        saved = await sql`insert into alarms (user_id, time, days, tz, once_at, label, kind, skip_done, enabled)
          values (${user.id}, ${b.time}, ${b.days}, ${b.tz}, ${onceAt}, ${label}, ${b.kind}, ${skip}, ${enabled}) returning *`
      } else {
        if (!Number.isInteger(b.id)) throw new ApiError(400, 'bad_request')
        saved = await sql`update alarms set time = ${b.time}, days = ${b.days}, tz = ${b.tz}, once_at = ${onceAt},
          label = ${label}, kind = ${b.kind}, skip_done = ${skip}, enabled = ${enabled}
          where id = ${b.id} and user_id = ${user.id} returning *`
        if (!saved.length) throw new ApiError(404, 'not_found')
      }
      await book(saved)
      return json({ alarms: await list(user) })
    },

    async 'POST alarm-delete'(req) {
      const user = await currentUser(req)
      const { id } = await readJson(req)
      if (!Number.isInteger(id)) throw new ApiError(400, 'bad_request')
      await sql`delete from alarms where id = ${id} and user_id = ${user.id}`
      return json({ alarms: await list(user) })
    },

    /** Daily cron. Harmless for anyone to call: it only books rings that are due anyway, at most hourly. */
    async 'GET plan-alarms'() {
      const claimed = await sql`insert into config as c (key, value) values ('planned', ${String(now())})
        on conflict (key) do update set value = excluded.value where c.value::bigint < ${now() - HOUR}::bigint returning key`
      if (!claimed.length) return json({ skipped: true })
      const alarms = await sql`select * from alarms a where enabled and exists (select 1 from devices d where d.user_id = a.user_id)`
      return json({ booked: await book(alarms) })
    },
  }

  /**
   * Handle one booked ring. The booking may be outdated (alarm changed or deleted) or
   * delivered twice, so the alarm itself decides and `last_at` is claimed exactly once.
   */
  async function fire({ id, at }) {
    const [alarm] = await sql`select * from alarms where id = ${id} and enabled`
    if (!alarm || now() - at > HOUR || !ringTimes(timing(alarm), at - 1, at).length) return 'outdated'
    // Read first: a failure here is retried, a failure after the claim would lose the ring.
    const message = buildMessage(alarm, await progressOf(alarm.user_id), now())
    const claimed = await sql`update alarms set last_at = ${new Date(at).toISOString()}, enabled = (days <> 0)
      where id = ${id} and (last_at is null or last_at < ${new Date(at).toISOString()}) returning id`
    if (!claimed.length) return 'duplicate'
    if (!message) return 'goal reached'
    return `sent to ${await deliver(alarm.user_id, message)}`
  }

  return { routes, fire }
}

async function sendPush(device, payload, { subject, publicKey, privateKey }) {
  try {
    const r = await sendNotification(
      { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
      payload,
      { vapidDetails: { subject, publicKey, privateKey }, TTL: 3600, urgency: 'high', timeout: 10_000 },
    )
    return r.statusCode
  } catch (e) {
    return e.statusCode ?? 599
  }
}
