import { neon } from '@neondatabase/serverless'
import { createApi } from '../server/api.js'

let handle
const run = (req) => {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL
  if (!url) return Response.json({ error: 'server' }, { status: 503 })
  handle ??= createApi(neon(url))
  return handle(req)
}

export const GET = run
export const POST = run
export const PUT = run
