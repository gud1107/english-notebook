import { messageOf, request } from './api'

/** `install`: iPhone and iPad allow notifications only for pages added to the home screen. */
export type PushSupport = 'ok' | 'install' | 'none'
export type PushState = 'on' | 'off' | 'blocked'

const SEEN_KEY = 'english-notebook:push-seen'
const DAY = 86_400_000

const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export const pushSupport: PushSupport =
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window ? 'ok' : isApple ? 'install' : 'none'

async function currentSubscription() {
  if (pushSupport !== 'ok') return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}

export async function pushState(): Promise<PushState> {
  if (pushSupport !== 'ok') return 'off'
  if (Notification.permission === 'denied') return 'blocked'
  return Notification.permission === 'granted' && (await currentSubscription()) ? 'on' : 'off'
}

const bytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

const register = (sub: PushSubscription) => request('POST', 'subscribe', sub.toJSON())

/** Call straight from a tap: browsers show the permission question only then. Returns an error message or null. */
export async function enablePush(): Promise<string | null> {
  if ((await Notification.requestPermission()) !== 'granted') return '알림이 허용되지 않았어요.'
  const key = await request('GET', 'push-key')
  if (key.status !== 200) return messageOf(key)
  try {
    await navigator.serviceWorker.register('/sw.js')
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(String(key.body.key)) })
    const reply = await register(sub)
    if (reply.status === 200) return null
    await sub.unsubscribe()
    return messageOf(reply)
  } catch {
    return '이 브라우저에서 알림을 켜지 못했어요. 크롬이나 사파리에서 다시 해 주세요.'
  }
}

/** Also used when signing out, so the next person does not get these notifications. */
export async function disablePush() {
  try {
    const sub = await currentSubscription()
    if (!sub) return
    await request('POST', 'unsubscribe', { endpoint: sub.endpoint })
    await sub.unsubscribe()
  } catch {
    /* the server forgets unreachable devices by itself */
  }
}

export function initPush() {
  if (pushSupport !== 'ok') return
  // A tapped notification opens its question in the page that is already open.
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (typeof e.data?.open === 'string') window.location.hash = e.data.open.replace(/^.*#/, '')
  })
  // Browsers sometimes replace the address of a device, so tell the server now and then.
  void (async () => {
    try {
      const sub = await currentSubscription()
      if (!sub || Date.now() - Number(localStorage.getItem(SEEN_KEY)) < DAY) return
      if ((await register(sub)).status === 200) localStorage.setItem(SEEN_KEY, String(Date.now()))
    } catch {
      /* tried again on the next visit */
    }
  })()
}
