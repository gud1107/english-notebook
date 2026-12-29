// "Send as a link": a copy of the record waits here for a week, so that the link stays short enough for a chat app.
// Whoever has the link can read the copy, therefore the id is long and random. It holds study records only.
import { createHash, randomBytes } from 'node:crypto'
import { ApiError, json } from './http.js'

const DAYS = 7
const MAX_CODE = 300_000
const sha = (s) => createHash('sha256').update(s).digest('hex')

export const createShareTable = (sql) => sql`create table if not exists shares (
  id text primary key, code text not null, expires_at timestamptz not null)`

export function createShare(sql, { readJson, limit }) {
  return {
    async 'POST share'(req) {
      const { code } = await readJson(req)
      if (typeof code !== 'string' || !/^[A-Za-z0-9_-]{20,}$/.test(code)) throw new ApiError(400, 'bad_request')
      if (code.length > MAX_CODE) throw new ApiError(413, 'too_large')
      await limit(`share:${req.headers.get('x-real-ip') ?? 'local'}`, 30, 3600)
      const id = randomBytes(16).toString('base64url')
      await sql`delete from shares where expires_at < now()`
      await sql`insert into shares (id, code, expires_at) values (${sha(id)}, ${code}, now() + ${DAYS}::int * interval '1 day')`
      return json({ id, days: DAYS })
    },
    async 'GET share'(req) {
      const id = new URL(req.url).searchParams.get('id') ?? ''
      const [row] = await sql`select code from shares where id = ${sha(id)} and expires_at > now()`
      if (!row) throw new ApiError(404, 'share_gone')
      return json({ code: row.code })
    },
  }
}
