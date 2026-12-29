import { useSyncExternalStore } from 'react'
import { messageOf, request } from './api'
import { compare, emptyProgress, isEmpty, itemKeys, mergeProgress, parseProgress, type Joined } from './progress'
import { disablePush } from './push'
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

/** `joined`: what the last sign-in moved from this browser to the account. `notice`: outcome of a social sign-in. */
let snapshot: { meta: Meta | null; status: SyncStatus; joined: Joined | null; notice: string } = { meta: null, status: 'idle', joined: null, notice: '' }
/** Items studied here without an account, while they are on their way into one. */
let guest: Set<string> | null = null
let joining: Joined | null = null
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
  snapshot = { ...snapshot, meta: readMeta(), status }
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
      if (guest) snapshot = { ...snapshot, joined: joining ?? { added: guest.size, same: 0 } }
      guest = joining = null
      writeMeta({ ...now, rev, dirty: !unchanged })
      if (unchanged) return publish('idle')
      continue
    }
    if (meta.dirty ? reply.status !== 409 : reply.status !== 200) return publish('offline')

    const remote = parseProgress(reply.body.data)
    if (now.dirty) {
      // Both sides changed: merge, then send the result on top of the newer revision.
      if (remote) {
        if (guest) joining = compare(guest, itemKeys(remote))
        replaceProgress(mergeProgress(freshProgress(), remote))
      }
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

/** Returns an error message, or null when signed in. */
export async function signIn(kind: 'login' | 'signup', name: string, password: string): Promise<string | null> {
  const reply = await request('POST', kind, { name, password })
  if (reply.status !== 200) return messageOf(reply)
  await enter(String(reply.body.name))
  return null
}

/** The browser has a session for `account` now: bring both records together. */
async function enter(account: string) {
  const old = readMeta()
  guest = joining = null
  snapshot = { ...snapshot, joined: null, notice: '' }
  if (old?.name === account) writeMeta(old)
  else {
    // Another person's progress must not leak into this account; a guest's is carried over.
    if (old) replaceProgress(emptyProgress())
    const own = freshProgress()
    const studied = !old && !isEmpty(own)
    if (studied) guest = itemKeys(own)
    writeMeta({ name: account, rev: 0, dirty: studied })
  }
  await syncNow()
}

const OUTCOMES: Record<string, string> = {
  linked: '연결했어요. 다음부터는 이 버튼으로도 같은 계정에 들어올 수 있어요.',
  taken: '이미 다른 계정에 연결된 소셜 계정이에요. 그 계정으로 로그인해서 쓰거나, 그 계정을 지운 뒤에 다시 연결해 주세요.',
  cancelled: '로그인을 취소했어요.',
  expired: '시간이 지나서 로그인하지 못했어요. 다시 눌러 주세요.',
  failed: '소셜 로그인을 마치지 못했어요. 다시 해 보고, 계속 안 되면 아이디로 로그인해 주세요.',
}

/** Coming back from Google, Kakao and the like: the address says how it went (?login=…). */
async function finishSocial() {
  const outcome = new URLSearchParams(window.location.search).get('login')
  if (!outcome) return false
  history.replaceState(null, '', `${window.location.pathname}#/account`)
  if (outcome === 'ok' || outcome === 'linked') {
    const me = await request('GET', 'me')
    if (me.status === 200) await enter(String(me.body.name))
  }
  snapshot = { ...snapshot, notice: OUTCOMES[outcome] ?? '' }
  publish(snapshot.status)
  return true
}

/** False = there are unsaved answers and `force` was not given. */
export async function signOut(force = false): Promise<boolean> {
  if (!force) {
    await syncNow()
    if (readMeta()?.dirty) return false
  }
  await disablePush()
  await request('POST', 'logout', {})
  snapshot = { ...snapshot, joined: null, notice: '' }
  writeMeta(null)
  // The account keeps the progress. Leaving it here would show it to the next person.
  replaceProgress(emptyProgress())
  publish('idle')
  return true
}

/** `proof`: the password, or the account name when the account has none. */
export async function deleteAccount(proof: { password: string } | { confirm: string }): Promise<string | null> {
  const reply = await request('POST', 'remove', proof)
  if (reply.status !== 200) return messageOf(reply)
  await disablePush()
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
  void finishSocial().then((done) => (done ? undefined : syncNow()))
}

