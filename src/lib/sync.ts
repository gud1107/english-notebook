import { useSyncExternalStore } from 'react'
import { emptyProgress, isEmpty, mergeProgress, parseProgress } from './progress'
import { freshProgress, replaceProgress, setChangeListener } from './store'

/**
 * Keeps this device and the account in step. The device copy stays the working copy,
 * so studying never waits for the network. `rev` is the server revision last seen here,
 * `dirty` means there are answers the server does not have yet.
 */
interface Meta {
  name: string
  rev: number
  dirty: boolean
}

export type SyncStatus = 'idle' | 'saving' | 'offline' | 'signed-out'

const KEY = 'english-notebook:account'
const MERGE_TRIES = 5

let snapshot: { meta: Meta | null; status: SyncStatus } = { meta: null, status: 'idle' }
const listeners = new Set<() => void>()

function readMeta(): Meta | null {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return m && typeof m.name === 'string' && Number.isInteger(m.rev) ? { name: m.name, rev: m.rev, dirty: !!m.dirty } : null
  } catch {
    return null
  }
}

function writeMeta(meta: Meta | null) {
  try {
    if (meta) localStorage.setItem(KEY, JSON.stringify(meta))
    else localStorage.removeItem(KEY)
  } catch {
    /* the store already warns when nothing can be saved */
  }
  publish(snapshot.status)
}

function publish(status: SyncStatus) {
  snapshot = { meta: readMeta(), status }
  listeners.forEach((l) => l())
}

export const useAccount = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => snapshot,
  )

type Reply = { status: number; body: Record<string, unknown> }

/** Status 0 = no usable answer (offline, or the server is down). */
async function request(method: string, action: string, body?: unknown): Promise<Reply> {
  const text = body === undefined ? undefined : JSON.stringify(body)
  try {
    const res = await fetch(`/api/${action}`, {
      method,
      headers: text ? { 'content-type': 'application/json' } : undefined,
      body: text,
      // Lets a small save finish while the page is closing.
      keepalive: !!text && text.length < 20_000,
    })
    if (!res.headers.get('content-type')?.includes('json')) return { status: 0, body: {} }
    return { status: res.status, body: await res.json() }
  } catch {
    return { status: 0, body: {} }
  }
}

let running: Promise<void> | null = null
let again = false

/** Send or fetch whatever is newer. Calls during a run are folded into one more run. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await syncOnce()
    } while (again)
  })().finally(() => {
    running = null
  })
  return running
}

async function syncOnce() {
  for (let i = 0; i < MERGE_TRIES; i++) {
    const meta = readMeta()
    if (!meta) return publish('idle')
    publish('saving')
    const sent = freshProgress()
    const reply = meta.dirty
      ? await request('PUT', 'progress', { rev: meta.rev, data: sent })
      : await request('GET', 'progress')

    // The learner may have signed out or switched accounts while we waited.
    const now = readMeta()
    if (!now || now.name !== meta.name) return publish('idle')
    if (reply.status === 401) return publish('signed-out')
    const rev = Number(reply.body.rev)

    if (meta.dirty && reply.status === 200) {
      const unchanged = freshProgress() === sent
      writeMeta({ ...now, rev, dirty: !unchanged })
      if (unchanged) return publish('idle')
      continue
    }
    if (meta.dirty ? reply.status !== 409 : reply.status !== 200) return publish('offline')

    const remote = parseProgress(reply.body.data)
    if (now.dirty) {
      // Both sides changed: merge, then send the result on top of the newer revision.
      if (remote) replaceProgress(mergeProgress(freshProgress(), remote))
      writeMeta({ ...now, rev, dirty: true })
      continue
    }
    if (rev !== now.rev) {
      replaceProgress(remote ?? emptyProgress())
      writeMeta({ ...now, rev })
    }
    return publish('idle')
  }
  publish('offline')
}

const ERRORS: Record<string, string> = {
  bad_name: '아이디는 영어 소문자, 숫자, 밑줄(_)로 3~20자까지 쓸 수 있어요.',
  bad_password: '비밀번호는 8자 이상으로 정해 주세요.',
  name_taken: '이미 쓰고 있는 아이디예요. 다른 아이디를 골라 주세요.',
  wrong_login: '아이디나 비밀번호가 맞지 않아요.',
  wrong_password: '비밀번호가 맞지 않아요.',
  too_many: '시도가 너무 많았어요. 15분쯤 뒤에 다시 해 주세요.',
  signed_out: '로그인이 풀렸어요. 다시 로그인해 주세요.',
}
const messageOf = (r: Reply) => ERRORS[String(r.body.error)] ?? '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'

/** Returns an error message, or null when signed in. */
export async function signIn(kind: 'login' | 'signup', name: string, password: string): Promise<string | null> {
  const reply = await request('POST', kind, { name, password })
  if (reply.status !== 200) return messageOf(reply)
  const account = String(reply.body.name)
  const old = readMeta()
  if (old?.name === account) writeMeta(old)
  else {
    // Another person's progress must not leak into this account; a guest's is carried over.
    if (old) replaceProgress(emptyProgress())
    writeMeta({ name: account, rev: 0, dirty: !old && !isEmpty(freshProgress()) })
  }
  await syncNow()
  return null
}

/** False = there are unsaved answers and `force` was not given. */
export async function signOut(force = false): Promise<boolean> {
  if (!force) {
    await syncNow()
    if (readMeta()?.dirty) return false
  }
  await request('POST', 'logout', {})
  writeMeta(null)
  // The account keeps the progress. Leaving it here would show it to the next person.
  replaceProgress(emptyProgress())
  publish('idle')
  return true
}

export async function deleteAccount(password: string): Promise<string | null> {
  const reply = await request('POST', 'remove', { password })
  if (reply.status !== 200) return messageOf(reply)
  writeMeta(null)
  publish('idle')
  return null
}

export function initSync() {
  publish('idle')
  let timer: ReturnType<typeof setTimeout> | undefined
  setChangeListener(() => {
    const meta = readMeta()
    if (!meta) return
    // Recorded right away, so closing the page before the upload loses nothing.
    if (!meta.dirty) writeMeta({ ...meta, dirty: true })
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 800)
  })
  document.addEventListener('visibilitychange', () => {
    if (readMeta()) void syncNow()
  })
  window.addEventListener('online', () => void syncNow())
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) publish(snapshot.status)
  })
  void syncNow()
}

