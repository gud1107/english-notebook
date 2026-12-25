// Weekly league between people who chose to take part. Others see only the nickname and the points.
import { standing } from '../src/lib/league.js'
import { ApiError, json } from './http.js'

const NICK = /^[가-힣a-zA-Z0-9]+( [가-힣a-zA-Z0-9]+)*$/
const SHOWN = 30

export const createLeagueTable = (sql) => sql`create table if not exists league (
  user_id int primary key references users(id) on delete cascade,
  nick text not null, week text not null default '', tier int not null default 0, points int not null default 0)`

/** @param now clock in ms */
export function createLeague(sql, now, { currentUser, readJson, limit }) {
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now())

  /** Points come from the saved progress, never from a number the browser sends. */
  async function refresh(userId, progress) {
    const s = standing(progress?.days, today())
    const [row] = await sql`update league set week = ${s.week}, tier = ${s.tier}, points = ${s.points}
      where user_id = ${userId} returning nick`
    return row && { ...s, nick: row.nick }
  }

  async function show(user) {
    const [row] = await sql`select data from progress where user_id = ${user.id}`
    const me = await refresh(user.id, row?.data && JSON.parse(row.data))
    if (!me) return json({ joined: false })
    const others = await sql`select nick, points from league
      where week = ${me.week} and tier = ${me.tier} and user_id <> ${user.id} order by points desc limit ${SHOWN}`
    return json({ joined: true, ...me, players: [{ nick: me.nick, points: me.points, me: true }, ...others] })
  }

  return {
    refresh,
    routes: {
      'GET league': async (req) => show(await currentUser(req)),

      async 'POST league'(req) {
        const user = await currentUser(req)
        await limit(`league:${user.id}`, 20, 3600)
        const nick = String((await readJson(req)).nick ?? '').normalize('NFC').trim()
        if (nick.length < 2 || nick.length > 12 || !NICK.test(nick)) throw new ApiError(400, 'bad_nick')
        await sql`insert into league (user_id, nick) values (${user.id}, ${nick})
          on conflict (user_id) do update set nick = excluded.nick`
        return show(user)
      },

      async 'POST league-leave'(req) {
        const user = await currentUser(req)
        await sql`delete from league where user_id = ${user.id}`
        return json({ joined: false })
      },
    },
  }
}
