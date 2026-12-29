// Sign in with Google, Kakao, Naver or GitHub (OAuth code flow, all secrets stay on the server).
//
//   1. <site>/api/oauth-start      sets a one-time cookie on that site and goes to the provider
//   2. SITES.english/api/oauth-callback   the only address registered at the providers; trades the code for the user's id
//   3. <site>/api/oauth-finish     signs in, only if the cookie of step 1 is there
//
// The cookie check in step 3 is what stops somebody else's link from signing a visitor in to the wrong account.
// Only the provider's user id is stored. Names, addresses and tokens are neither asked for nor kept.
import { createHash, randomBytes } from 'node:crypto'
import { ApiError, json } from './http.js'
import { SITES } from './sites.js'

const NONCE = '__Host-oauth'
const WAIT_MINUTES = 10
const sha = (s) => createHash('sha256').update(s).digest('hex')
const random = () => randomBytes(32).toString('base64url')

const PROVIDERS = {
  google: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth', scope: 'openid',
    token: 'https://oauth2.googleapis.com/token', user: 'https://openidconnect.googleapis.com/v1/userinfo', id: (u) => u.sub,
  },
  kakao: {
    authorize: 'https://kauth.kakao.com/oauth/authorize',
    token: 'https://kauth.kakao.com/oauth/token', user: 'https://kapi.kakao.com/v2/user/me', id: (u) => u.id,
  },
  naver: {
    authorize: 'https://nid.naver.com/oauth2.0/authorize',
    token: 'https://nid.naver.com/oauth2.0/token', user: 'https://openapi.naver.com/v1/nid/me', id: (u) => u.response?.id,
  },
  github: {
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token', user: 'https://api.github.com/user', id: (u) => u.id,
  },
}

export async function createSocialTables(sql) {
  await sql`create table if not exists identities (
    provider text not null, sub text not null, user_id int not null references users(id) on delete cascade,
    primary key (provider, sub))`
  await sql`create table if not exists oauth (
    key text primary key, provider text not null, app text not null, nonce text not null,
    link int references users(id) on delete cascade, sub text, expires_at timestamptz not null)`
}

export function createSocial(sql, deps, { currentUser, startSession, limit }) {
  const env = deps.env ?? process.env
  const fetcher = deps.fetch ?? fetch
  const sites = deps.sites ?? SITES
  const callback = `${sites.english}/api/oauth-callback`
  const keysOf = (name) => {
    const [id, secret] = [env[`${name.toUpperCase()}_CLIENT_ID`], env[`${name.toUpperCase()}_CLIENT_SECRET`]]
    return Object.hasOwn(PROVIDERS, name) && id && secret ? { id, secret } : null
  }
  const go = (url, cookies = []) => {
    const res = new Response(null, { status: 302, headers: { location: url, 'cache-control': 'no-store' } })
    for (const c of cookies) res.headers.append('set-cookie', c)
    return res
  }
  const nonceCookie = (value, seconds) => `${NONCE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`
  const query = (req) => new URL(req.url).searchParams
  /** Back to the site with the outcome, which its page shows and then removes from the address. */
  const home = (app, outcome, cookies) => go(`${sites[app]}/?login=${outcome}`, [nonceCookie('', 0), ...(cookies ?? [])])

  async function userIdAt(provider, code, state) {
    const { id, secret } = keysOf(provider)
    const p = PROVIDERS[provider]
    const got = await fetcher(p.token, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: id, client_secret: secret, code, state, redirect_uri: callback }).toString(),
    })
    const { access_token: token } = await got.json()
    if (!token) return null
    const user = await fetcher(p.user, { headers: { authorization: `Bearer ${token}`, accept: 'application/json', 'user-agent': 'study-sites' } })
    const sub = user.ok ? p.id(await user.json()) : null
    return sub ? String(sub) : null
  }

  async function newUser() {
    for (;;) {
      const name = `user_${randomBytes(5).toString('hex')}`
      const [user] = await sql`with u as (
          insert into users (name, pass) values (${name}, '') on conflict (name) do nothing returning id)
        insert into progress (user_id) select id from u returning user_id as id`
      if (user) return user.id
    }
  }

  return {
    async 'GET providers'() {
      return json({ providers: Object.keys(PROVIDERS).filter(keysOf) })
    },

    async 'GET me'(req) {
      const user = await currentUser(req)
      const rows = await sql`select provider from identities where user_id = ${user.id} order by provider`
      return json({ name: user.name, password: !!user.pass, social: rows.map((r) => r.provider) })
    },

    async 'GET oauth-start'(req) {
      const provider = query(req).get('provider') ?? ''
      const app = query(req).get('app') ?? ''
      const keys = keysOf(provider)
      if (!keys || !Object.hasOwn(sites, app)) throw new ApiError(400, 'bad_request')
      await limit(`oauth:${req.headers.get('x-real-ip') ?? 'local'}`, 60, 900)
      // "Connect" on the account page: the provider is added to the account that is signed in now.
      const link = query(req).get('link') ? (await currentUser(req)).id : null
      const [state, nonce] = [random(), random()]
      await sql`delete from oauth where expires_at < now()`
      await sql`insert into oauth (key, provider, app, nonce, link, expires_at)
        values (${sha(state)}, ${provider}, ${app}, ${sha(nonce)}, ${link}, now() + ${WAIT_MINUTES}::int * interval '1 minute')`
      const p = PROVIDERS[provider]
      const params = new URLSearchParams({ response_type: 'code', client_id: keys.id, redirect_uri: callback, state, ...(p.scope && { scope: p.scope }) })
      return go(`${p.authorize}?${params}`, [nonceCookie(nonce, WAIT_MINUTES * 60)])
    },

    async 'GET oauth-callback'(req) {
      const state = query(req).get('state') ?? ''
      const [row] = await sql`delete from oauth where key = ${sha(state)} and sub is null and expires_at > now() returning *`
      if (!row) return home('english', 'expired')
      const code = query(req).get('code')
      if (!code) return home(row.app, 'cancelled')
      const sub = await userIdAt(row.provider, code, state).catch(() => null)
      if (!sub) return home(row.app, 'failed')
      const ticket = random()
      await sql`insert into oauth (key, provider, app, nonce, link, sub, expires_at)
        values (${sha(ticket)}, ${row.provider}, ${row.app}, ${row.nonce}, ${row.link}, ${sub}, now() + interval '2 minutes')`
      return go(`${sites[row.app]}/api/oauth-finish?ticket=${ticket}`)
    },

    async 'GET oauth-finish'(req) {
      const nonce = (req.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${NONCE}=`))?.slice(NONCE.length + 1)
      const [row] = await sql`delete from oauth where key = ${sha(query(req).get('ticket') ?? '')} and sub is not null and expires_at > now() returning *`
      if (!row) return home('english', 'expired')
      if (!nonce || sha(nonce) !== row.nonce) return home(row.app, 'failed')
      const [known] = await sql`select user_id from identities where provider = ${row.provider} and sub = ${row.sub}`
      if (row.link && known && known.user_id !== row.link) return home(row.app, 'taken')
      const userId = known?.user_id ?? row.link ?? (await newUser())
      if (!known) await sql`insert into identities (provider, sub, user_id) values (${row.provider}, ${row.sub}, ${userId}) on conflict do nothing`
      return home(row.app, row.link ? 'linked' : 'ok', [(await startSession(userId))['set-cookie']])
    },
  }
}
