// Shows study notifications. Deliberately no caching: the page always comes from the network.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let m = {}
  try {
    m = e.data.json()
  } catch {
    /* a notification must be shown anyway */
  }
  e.waitUntil(
    self.registration.showNotification(m.title ?? '영어 연습장', {
      body: m.body ?? '눌러서 공부를 시작해요',
      icon: '/icon-192.png',
      badge: '/badge.png',
      lang: 'ko',
      // A newer reminder replaces an unanswered one instead of piling up.
      tag: 'study',
      renotify: true,
      data: { url: m.url ?? '/' },
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { url } = e.notification.data
  e.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (!open) return self.clients.openWindow(url)
      open.postMessage({ open: url })
      return open.focus()
    })(),
  )
})
