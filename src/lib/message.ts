import { lessonById } from '../data/grammar'
import { PATTERNS } from '../data/patterns'
import { SOUNDS } from '../data/sounds'
import { TALKS } from '../data/talks'
import { WORD_BY_ID } from '../data/words'
import { fromBase64, gunzip, gzip, toBase64 } from './pack'
import { dayKey, emptyProgress, parseProgress, streak, type Progress, type TestRecord } from './progress'
import { unsent } from './qr'

/**
 * Today's study as a message for a chat or a memo. The first part is for people. The code at the end
 * holds the whole record, so that a day whose message was never sent is not missing on the other device.
 */

/** Longer lists end with "and N more", to keep the message readable. */
const MAX_LIST = 30
const OPEN = '[영어연습장:'
const CODE = /\[영어연습장:([A-Za-z0-9+/=\s]*)(\]?)/
const MINUTE = 60_000

const list = (items: string[]) =>
  items.slice(0, MAX_LIST).join(', ') + (items.length > MAX_LIST ? ` 외 ${items.length - MAX_LIST}개` : '')

/** Items per title, such as "카페에서 주문하기 4문장". */
function counted(titles: string[], unit: string) {
  const n = new Map<string, number>()
  for (const t of titles) n.set(t, (n.get(t) ?? 0) + 1)
  return list([...n].map(([title, count]) => `${title} ${count}${unit}`))
}

/** The part for people. */
export function todayText(p: Progress, now = Date.now()): string {
  const day = dayKey(now)
  const date = new Date(now)
  const n = p.days[day] ?? 0
  const lines = [`영어 연습장 ${date.getMonth() + 1}월 ${date.getDate()}일 공부 기록`]
  if (!n) return [...lines, '오늘은 아직 푼 문제가 없어요.'].join('\n')
  lines.push(`오늘 ${n}문제${n >= p.settings.goal ? ' (목표 달성)' : ` (목표 ${p.settings.goal}문제)`}, 연속 ${streak(p, now)}일`)

  const words: Record<'right' | 'wrong', string[]> = { right: [], wrong: [] }
  const examples: string[] = []
  const talks: string[] = []
  const patterns: string[] = []
  const grammar: string[] = []
  const grammarWrong: string[] = []
  const sounds: string[] = []
  for (const [key, ok] of Object.entries(p.today.day === day ? p.today.done : {})) {
    const [kind, id, sub] = [key[0], key.slice(2), key.slice(2).split('/')]
    const word = WORD_BY_ID.get(id)
    if (kind === 'w' && word) words[ok ? 'right' : 'wrong'].push(`${word.en} ${word.ko}`)
    if (kind === 's' && word) examples.push(word.ex)
    const talk = kind === 's' && sub[0] === 'talk' && TALKS.find((t) => t.id === sub[1])
    if (talk) talks.push(talk.title)
    const pattern = kind === 's' && sub[0] === 'pattern' && PATTERNS.find((x) => x.id === sub[1])
    if (pattern) patterns.push(pattern.frame)
    const lesson = kind === 'g' && lessonById(sub[0])
    if (lesson) (ok ? grammar : grammarWrong).push(lesson.title)
    const sound = kind === 'p' && SOUNDS.find((s) => s.id === id)
    if (sound) sounds.push(sound.title)
  }
  const add = (title: string, text: string) => text && lines.push('', title, text)
  add(`맞힌 단어 ${words.right.length}개`, list(words.right))
  add(`다시 볼 단어 ${words.wrong.length}개`, list(words.wrong))
  add('문법', counted(grammar, '문제'))
  add('다시 볼 문법', counted(grammarWrong, '문제'))
  add('회화', counted(talks, '문장'))
  add('표현 패턴', counted(patterns, '문장'))
  add(`예문 ${examples.length}개`, list(examples))
  add('발음', list(sounds))
  return lines.join('\n')
}

/** Whole minutes are exact enough for reviews and make the code a good deal shorter. */
const shorter = (p: Progress): Progress => ({
  ...p,
  words: Object.fromEntries(
    Object.entries(p.words).map(([k, w]) => {
      const last = Math.floor(w.last / MINUTE) * MINUTE
      return [k, w.due === undefined ? { ...w, last } : { ...w, last, due: Math.floor(w.due / MINUTE) * MINUTE }]
    }),
  ),
})

export async function writeMessage(p: Progress, now = Date.now()): Promise<string> {
  const code = toBase64(await gzip(new TextEncoder().encode(JSON.stringify(shorter(p)))))
  return `${todayText(p, now)}\n\n이어서 공부하려면 이 메시지를 모두 복사해서 영어 연습장의 '내 기록 > 가져오기'에 붙여 넣으세요.\n${OPEN}${code}]`
}

/** `none`: there is no code in the text. `cut`: the code is there, but not all of it. */
export async function readMessage(text: string): Promise<Progress | 'none' | 'cut'> {
  const found = CODE.exec(text)
  if (!found) return 'none'
  if (!found[2]) return 'cut'
  try {
    // Some apps break long lines.
    const json = new TextDecoder().decode(await gunzip(fromBase64(found[1].replace(/\s/g, ''))))
    return parseProgress(JSON.parse(json)) ?? 'none'
  } catch {
    return 'cut'
  }
}

/** For QR codes: only what is new or has changed since the codes were last scanned. `sent` = marks from that time. */
export async function packNew(p: Progress, sent: string[]) {
  const { settings, settingsAt, today, tests, v, ...rest } = shorter(p)
  const { news, marks, count } = unsent(
    {
      ...rest,
      tests: Object.fromEntries(tests.map((t) => [`${t.unit}@${t.at}`, t])),
      today: Object.fromEntries(Object.entries(today.done).map(([k, ok]) => [`${today.day} ${k}`, ok])),
      settings: settingsAt ? { settings, settingsAt } : {},
    },
    sent,
  )
  const cut = today.day.length + 1
  const newSettings = Object.keys(news.settings).length > 0
  const part: Progress = {
    ...news,
    v,
    tests: Object.values(news.tests) as TestRecord[],
    today: { day: today.day, done: Object.fromEntries(Object.entries(news.today).map(([k, ok]) => [k.slice(cut), ok])) },
    // Unchanged settings go along as "never set", so that they lose against the ones on the phone.
    settings: newSettings ? settings : emptyProgress().settings,
    settingsAt: newSettings ? settingsAt : 0,
  }
  return { news: part, marks, z: count ? await gzip(new TextEncoder().encode(JSON.stringify(part))) : undefined }
}

/** The whole record, to be read with `unpackNew`. */
export const packAll = (p: Progress) => gzip(new TextEncoder().encode(JSON.stringify(shorter(p))))

export async function unpackNew(z: Uint8Array<ArrayBuffer>): Promise<Progress | undefined> {
  try {
    return parseProgress(JSON.parse(new TextDecoder().decode(await gunzip(z)))) ?? undefined
  } catch {
    return
  }
}
