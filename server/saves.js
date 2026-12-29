// One saved record per user and site. The sites merge; the server only refuses to overwrite a newer copy.
import { ApiError, json } from './http.js'
import { SAVE_APPS } from './sites.js'

const MAX_SAVE = 3_000_000

export const createSaveTable = (sql) => sql`create table if not exists saves (
  user_id int not null references users(id) on delete cascade, app text not null,
  data text not null, rev int not null, updated_at timestamptz not null default now(), primary key (user_id, app))`

export function createSaves(sql, { currentUser, readJson }) {
  const known = (app) => {
    if (!SAVE_APPS.includes(app)) throw new ApiError(400, 'bad_request')
    return app
  }
  const load = async (user, app) => {
    const [row] = await sql`select data, rev from saves where user_id = ${user.id} and app = ${app}`
    return { rev: row?.rev ?? 0, data: row ? JSON.parse(row.data) : null }
  }
  return {
    async 'GET save'(req) {
      const app = known(new URL(req.url).searchParams.get('app'))
      const user = await currentUser(req)
      return json({ name: user.name, ...(await load(user, app)) })
    },

    /** Same rule as for the English record: 409 brings the newer copy to merge. */
    async 'PUT save'(req) {
      const user = await currentUser(req)
      const { app, rev, data } = await readJson(req, MAX_SAVE)
      known(app)
      if (!Number.isInteger(rev) || !data || typeof data !== 'object' || Array.isArray(data)) throw new ApiError(400, 'bad_request')
      const text = JSON.stringify(data)
      const [saved] = rev === 0
        ? await sql`insert into saves (user_id, app, data, rev) values (${user.id}, ${app}, ${text}, 1)
            on conflict (user_id, app) do nothing returning rev`
        : await sql`update saves set data = ${text}, rev = rev + 1, updated_at = now()
            where user_id = ${user.id} and app = ${app} and rev = ${rev} returning rev`
      return saved ? json({ rev: saved.rev }) : json(await load(user, app), 409)
    },
  }
}
