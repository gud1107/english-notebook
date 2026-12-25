import { getApi } from '../server/vercel.js'

const run = (req) => getApi()?.handle(req) ?? Response.json({ error: 'server' }, { status: 503 })

export const GET = run
export const POST = run
export const PUT = run
