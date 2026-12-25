// The API as it runs on Vercel: Neon for storage, Vercel Queues for delayed delivery.
import { neon } from '@neondatabase/serverless'
import { send } from '@vercel/queue'
import { createApi } from './api.js'

const MAX_RETENTION = 604_800

let api
export function getApi() {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL
  if (!url) return null
  api ??= createApi(neon(url), {
    site: `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'example.com'}`,
    enqueue: (message, delaySeconds, idempotencyKey) =>
      send('alarms', message, {
        delaySeconds,
        retentionSeconds: Math.min(MAX_RETENTION, delaySeconds + 3600),
        idempotencyKey,
      }),
  })
  return api
}
