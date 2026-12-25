// Vite plugin: serves /api locally with an in-process Postgres stored in .data/.
import { createApi } from './api.js'

export async function localSql(dir) {
  const { PGlite } = await import('@electric-sql/pglite')
  const db = new PGlite(dir)
  return async (strings, ...values) => (await db.sql(strings, ...values)).rows
}

async function localApiOn(dir) {
  const api = createApi(await localSql(dir), {
    // Stands in for the queue; bookings are lost when the dev server stops.
    enqueue: async (message, seconds) => {
      setTimeout(() => void api.fireAlarm(message).then((r) => console.log('alarm', message.id, r)), seconds * 1000).unref()
    },
  })
  return api
}

function mount(server) {
  let api
  server.middlewares.use('/api', async (req, res) => {
    api ??= localApiOn('.data')
    const chunks = []
    for await (const c of req) chunks.push(c)
    const request = new Request(`http://${req.headers.host}/api${req.url}`, {
      method: req.method,
      headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    })
    const response = await (await api).handle(request)
    res.statusCode = response.status
    response.headers.forEach((v, k) => res.setHeader(k, v))
    res.end(await response.text())
  })
}

export const localApi = () => ({ name: 'local-api', configureServer: mount, configurePreviewServer: mount })
