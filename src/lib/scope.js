// @ts-nocheck 모양은 scope.d.ts에 적는다
/*
 * [기록] 화면 맨 위의 '기록되는 범위' 판. 영어·코테·하루 한 생각·면접이 똑같은 이 파일과 scope.css를 쓴다(고치면 네 곳에 같이 넣는다).
 * 세 가지를 보여 준다: 언제부터 언제까지 있나, 어디까지 저장되나, 무엇이 남고 무엇이 안 남나(종류마다 같은 날짜 축 위의 띠).
 * 화면 방식이 사이트마다 달라서 DOM으로 바로 그린다. 무엇을 세는지는 사이트가 kinds로 넘긴다.
 */
const DAY = 86_400_000
/** 띠 한 줄의 최대 칸 수. 넘으면 한 칸이 여러 날이 된다 */
const CELLS = 60
/** 첫날부터 화면이 막대 하나로 차지 않게 하는 가장 짧은 축 */
const SHORTEST = 7

const startOfDay = (t) => new Date(t).setHours(0, 0, 0, 0)
/** 서머타임이 있어도 날 수가 어긋나지 않게 반올림한다 */
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY)

/** 밀리초, '2026-12-30', '2026-12-30 21:05:00'을 밀리초로. 읽을 수 없으면 NaN */
export function timeOf(v) {
  if (typeof v === 'number') return v
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/.exec(String(v))
  return m ? new Date(+m[1], m[2] - 1, +m[3], +(m[4] ?? 12), +(m[5] ?? 0)).getTime() : NaN
}

/** 종류들의 때를 하나의 날짜 축에 올린다. 때가 하나도 없으면 null */
export function spanOf(kinds, now = Date.now()) {
  // 시계가 빠른 기기에서 온 것은 오늘로 본다
  const rows = kinds.map((k) => (k.times ?? []).map(timeOf).filter((t) => t > 0).map((t) => Math.min(t, now)))
  const all = rows.flat()
  if (!all.length) return null
  const first = all.reduce((a, b) => Math.min(a, b))
  const last = all.reduce((a, b) => Math.max(a, b))
  const total = daysBetween(first, now) + 1
  const shown = Math.max(total, SHORTEST)
  const per = Math.ceil(shown / CELLS)
  const cells = Math.ceil(shown / per)
  const start = new Date(startOfDay(now))
  start.setDate(start.getDate() - cells * per + 1)
  return {
    first, last, total, per, start: start.getTime(),
    days: new Set(all.map(startOfDay)).size,
    rows: rows.map((times) => {
      const on = Array(cells).fill(false)
      for (const t of times) on[cells - 1 - Math.floor(daysBetween(t, now) / per)] = true
      return { on, days: new Set(times.map(startOfDay)).size }
    }),
  }
}

/** 어디까지 저장되는지. way는 이 브라우저, 내 계정, 다른 기기 차례 */
export function placeOf({ online, name, status }) {
  if (!online) return { way: ['on', 'off', 'off'], ask: 'move', say: '이 파일을 연 브라우저에만 있어요. 다른 기기로는 저절로 가지 않아서 직접 보내야 해요.' }
  if (name && status === 'signed-out') return { way: ['on', 'off', 'off'], ask: 'login', say: '로그인이 풀려서 지금은 이 브라우저에만 남아요. 다시 로그인하면 이어서 올라가요.' }
  if (!name) return { way: ['on', 'off', 'off'], ask: 'login', say: '이 브라우저에만 있어요. 브라우저의 사이트 데이터를 지우면 함께 사라지고, 다른 기기에서는 보이지 않아요.' }
  if (status === 'saving') return { way: ['on', 'wait', 'wait'], say: `${name} 계정에 올리는 중이에요.` }
  if (status === 'offline') return { way: ['on', 'wait', 'wait'], say: '지금은 계정에 연결하지 못했어요. 새 기록은 이 브라우저에 있고, 연결되면 저절로 올라가요.' }
  if (status === 'full') return { way: ['on', 'wait', 'wait'], say: '이 브라우저의 저장 공간이 모자라서 계정과 다 맞추지 못했어요.' }
  return { way: ['on', 'on', 'on'], say: `${name} 계정에 저장돼 있어요. 같은 아이디로 로그인한 기기에서 모두 보여요.` }
}

const dateText = (t, now) => {
  const d = new Date(t)
  return `${d.getFullYear() === new Date(now).getFullYear() ? '' : `${d.getFullYear()}년 `}${d.getMonth() + 1}월 ${d.getDate()}일`
}
export function headline(span, now = Date.now()) {
  if (!span) return '아직 남은 기록이 없어요'
  if (span.total === 1) return '오늘부터 기록하고 있어요'
  const from = dateText(span.first, now)
  if (startOfDay(span.first) === startOfDay(span.last)) return `${from}의 기록이 있어요`
  return `${from}부터 ${startOfDay(span.last) === startOfDay(now) ? '오늘' : dateText(span.last, now)}까지 기록돼 있어요`
}

const WAY = ['이 브라우저', '내 계정', '다른 기기']
const SAVED = { on: '저장됨', wait: '기다리는 중', off: '저장 안 됨' }
const SEEN = { on: '보임', wait: '기다리는 중', off: '안 보임' }

/**
 * kinds  [{ name, count, keep, times? }]  times가 없으면 날짜가 남지 않는 종류다
 * place  { online, name, status }  계정 상태
 * here   계정에 올리지 않고 이 기기에만 두는 것
 * never  아예 남기지 않는 것
 * login, move  단추를 눌렀을 때 할 일
 */
export function scopePanel({ kinds, place, here, never, login, move, button = '', now = Date.now() }) {
  const el = (tag, className, ...kids) => {
    const e = document.createElement(tag)
    if (className) e.className = className
    e.append(...kids.filter((k) => k || k === 0))
    return e
  }
  const span = spanOf(kinds, now)
  const { way, say, ask } = placeOf(place)

  const strip = (row) => {
    const e = el('div', 'scope-strip', ...row.on.map((on) => el('i', on ? 'on' : '')))
    e.setAttribute('role', 'img')
    e.setAttribute('aria-label', `기록이 있는 날 ${row.days}일`)
    return e
  }
  const rows = kinds.map((k, i) => {
    const dated = span?.rows[i].days
    return el('li', '',
      el('div', 'scope-name', el('b', '', k.name), el('span', 'scope-count', k.count)),
      dated ? strip(span.rows[i]) : el('div', 'scope-none', k.times ? '아직 없음' : '날짜 없이 저장'),
      el('p', 'scope-keep', k.keep))
  })
  const axis = span && el('div', 'scope-axis', el('span', '', dateText(span.start, now)), el('span', '', '오늘'))
  axis?.setAttribute('aria-hidden', 'true')

  const go = ask && el('button', button, ask === 'login' ? '로그인하기' : '다른 기기로 보내기')
  if (go) {
    go.type = 'button'
    go.onclick = ask === 'login' ? login : move
  }
  const only = (name, text) => text && el('div', '', el('dt', '', name), el('dd', '', text))
  const box = el('section', 'scope',
    el('h2', '', headline(span, now)),
    el('p', 'scope-sub', !span ? '공부를 시작하면 저절로 남아요. 따로 저장하지 않아도 돼요.' : span.total > 1 && `${span.total}일 가운데 ${span.days}일의 기록이 남아 있어요.`),
    el('ol', 'scope-way', ...WAY.map((name, i) => el('li', way[i], el('b', '', name), el('span', '', (i === 2 ? SEEN : SAVED)[way[i]])))),
    el('div', 'scope-say', el('p', '', say), go),
    el('h3', '', '무엇이 언제부터 남아 있나'),
    span && el('p', 'scope-sub', span.per > 1 ? `한 칸이 ${span.per}일이에요. 그사이에 기록이 있으면 색칠돼요.` : '한 칸이 하루예요. 기록이 있는 날이 색칠돼요.'),
    el('div', 'scope-kinds', axis, el('ul', '', ...rows)),
    (here || never) && el('dl', 'scope-not', only('이 기기에만 남는 것', here), only('남지 않는 것', never)))
  box.setAttribute('aria-label', '기록되는 범위')
  return box
}

/** 로그인 칸으로 내려가 바로 칠 수 있게 한다 */
export function toLogin() {
  document.querySelector('.account')?.scrollIntoView({ block: 'center' })
  document.querySelector('.account input')?.focus({ preventScroll: true })
}
