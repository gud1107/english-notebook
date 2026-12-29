import { LESSONS } from '../data/grammar'
import type { Level } from '../data/levels'
import { validPurposes } from '../data/purposes'
import { SENTENCES } from '../data/sentences'
import { UNITS, WORDS, type Unit, type Word } from '../data/words'
import { LEARNED } from './pick'

export type Mode = 'card' | 'choice' | 'spell'

export interface WordState {
  /** 0 new, 1 familiar, 2 recognised, 3+ can spell it (each step waits longer). */
  level: number
  ok: number
  no: number
  last: number
  /** When a level 3+ word should be reviewed again. */
  due?: number
  /** Answered wrong: to be practised again until it is right at the first try. */
  miss?: boolean
  /** Way of studying used last ("learn" screen), so that the next time is different. */
  via?: string
}

export interface SentenceState {
  ok: number
  no: number
  miss?: boolean
}

export interface TestRecord {
  unit: string
  at: number
  score: number
  total: number
}

export interface Progress {
  v: 1
  words: Record<string, WordState>
  sentences: Record<string, SentenceState>
  /** lesson id → question index → last answer was right */
  grammar: Record<string, Record<string, boolean>>
  tests: TestRecord[]
  /** unit id → best matching time in ms */
  match: Record<string, number>
  /** Own word list: word → when it was saved, or minus the time it was taken out (so that devices can agree). */
  stars: Record<string, number>
  /** Sounds that are easy to mix up: sound id → answers */
  sounds: Record<string, { ok: number; no: number }>
  /** Claimed rewards and bought items: "badge/…" or "item/…" → when */
  got: Record<string, number>
  /** local date → number of answers */
  days: Record<string, number>
  /** What was answered on the latest study day: "w/word", "s/sentence", "g/lesson/question" or "p/sound" → never wrong that day */
  today: { day: string; done: Record<string, boolean> }
  settings: Settings
  /** When the settings were last changed, to pick the newer ones when merging devices. */
  settingsAt: number
}

export interface Settings {
  /** Difficulty chosen by the learner, 1 to 4. */
  level: number
  /** Chosen study purposes (ids), whose words come up more often. */
  purposes: string[]
  goal: number
  pron: boolean
  sound: boolean
  /** Sounds and vibration for right and wrong answers. */
  fx: boolean
  /** Say the English word instead of choosing it. */
  voice: boolean
  /** Items the character wears. */
  outfit: string[]
  /** Ways of studying to mix on the "learn" screen (ids). Empty = all of them. */
  modes: string[]
}

export { LEARNED }
export const MAX_LEVEL = 10
const DAY = 86_400_000
const REVIEW_DAYS: Record<number, number> = { 3: 1, 4: 3, 5: 7, 6: 14, 7: 30, 8: 90, 9: 180, 10: 365 }

export const emptyProgress = (): Progress => ({
  v: 1,
  words: {},
  sentences: {},
  grammar: {},
  tests: [],
  match: {},
  stars: {},
  sounds: {},
  got: {},
  days: {},
  today: { day: '', done: {} },
  settings: { level: 1, purposes: [], goal: 20, pron: true, sound: true, fx: true, voice: false, outfit: [], modes: [] },
  settingsAt: 0,
})

export const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const countDay = (p: Progress, now: number, item: string, ok: boolean): Progress => {
  const k = dayKey(now)
  const done = p.today.day === k ? p.today.done : {}
  return {
    ...p,
    days: { ...p.days, [k]: (p.days[k] ?? 0) + 1 },
    today: { day: k, done: { ...done, [item]: ok && done[item] !== false } },
  }
}

export const wordState = (p: Progress, id: string): WordState =>
  p.words[id] ?? { level: 0, ok: 0, no: 0, last: 0 }

/** Remember that a new word has been introduced, so the intro is not repeated. */
export const seeWord = (p: Progress, id: string, now = Date.now()): Progress =>
  p.words[id] ? p : { ...p, words: { ...p.words, [id]: { ...wordState(p, id), last: now } } }

/** Flashcards are self-reported: they never count as right or wrong answers. */
function answerCard(w: WordState, ok: boolean, now: number): WordState {
  if (ok) return { ...w, last: now, level: Math.max(1, w.level) }
  return w.level >= LEARNED ? { ...w, last: now, level: 2, due: undefined } : { ...w, last: now }
}

function answerQuiz(w: WordState, ok: boolean, mode: 'choice' | 'spell', now: number): WordState {
  if (!ok)
    return {
      ...w,
      last: now,
      no: w.no + 1,
      level: w.level >= LEARNED ? 2 : Math.max(0, w.level - 1),
      due: undefined,
      miss: true,
    }
  const next: WordState = { ...w, last: now, ok: w.ok + 1, miss: false }
  if (mode === 'choice') {
    // Recognising a word does not prove that it can be spelled.
    if (w.level < 2) next.level = w.level + 1
    return next
  }
  const isDue = w.level >= LEARNED && (w.due ?? 0) <= now
  if (w.level < LEARNED || isDue) {
    next.level = Math.min(MAX_LEVEL, w.level + 1)
    if (next.level >= LEARNED) next.due = now + REVIEW_DAYS[next.level] * DAY
  }
  return next
}

/**
 * ok/no totals and level for one answer about a word. `retry` = asked again right after a mistake:
 * that is no proof of remembering it, so the word stays marked for next time.
 */
export function answerWord(p: Progress, id: string, ok: boolean, mode: Mode, now = Date.now(), retry = false): Progress {
  const w = wordState(p, id)
  const next = mode === 'card' ? answerCard(w, ok, now) : answerQuiz(w, ok, mode, now)
  if (retry && w.miss) next.miss = true
  return countDay({ ...p, words: { ...p.words, [id]: next } }, now, `w/${id}`, ok)
}

export function answerSentence(p: Progress, id: string, ok: boolean, now = Date.now(), retry = false): Progress {
  const s: SentenceState = p.sentences[id] ?? { ok: 0, no: 0 }
  const miss = !ok || (retry && !!s.miss)
  return countDay(
    { ...p, sentences: { ...p.sentences, [id]: { ok: s.ok + (ok ? 1 : 0), no: s.no + (ok ? 0 : 1), miss } } },
    now,
    `s/${id}`,
    ok,
  )
}

export function answerGrammar(p: Progress, lesson: string, q: number, ok: boolean, now = Date.now(), retry = false): Progress {
  return countDay({ ...p, grammar: { ...p.grammar, [lesson]: { ...p.grammar[lesson], [q]: ok && !retry } } }, now, `g/${lesson}/${q}`, ok)
}

export function answerSound(p: Progress, id: string, ok: boolean, now = Date.now()): Progress {
  const s = p.sounds[id] ?? { ok: 0, no: 0 }
  return countDay({ ...p, sounds: { ...p.sounds, [id]: { ok: s.ok + (ok ? 1 : 0), no: s.no + (ok ? 0 : 1) } } }, now, `p/${id}`, ok)
}

/** Remember how a word was studied. */
export const setVia = (p: Progress, id: string, via: string): Progress =>
  p.words[id] ? { ...p, words: { ...p.words, [id]: { ...p.words[id], via } } } : p

export const isStarred = (p: Progress, id: string) => p.stars[id] > 0

export const toggleStar = (p: Progress, id: string, now = Date.now()): Progress => ({
  ...p,
  stars: { ...p.stars, [id]: isStarred(p, id) ? -now : now },
})

export const addTest = (p: Progress, r: TestRecord): Progress => ({ ...p, tests: [...p.tests, r].slice(-100) })

export const addMatch = (p: Progress, unit: string, ms: number): Progress => ({
  ...p,
  match: { ...p.match, [unit]: Math.min(ms, p.match[unit] ?? Infinity) },
})

export function unitStats(p: Progress, u: Unit) {
  const levels = u.words.map((w) => wordState(p, w.en).level)
  const learned = levels.filter((l) => l >= LEARNED).length
  const points = levels.reduce((s, l) => s + Math.min(l, LEARNED), 0)
  return { learned, total: u.words.length, pct: Math.floor((points / (u.words.length * LEARNED)) * 100) }
}

export function lessonStats(p: Progress, id: string, total: number) {
  const vals = Object.values(p.grammar[id] ?? {})
  return { answered: vals.length, right: vals.filter(Boolean).length, total }
}

/** Words learned and lessons finished within one difficulty level. */
export function levelStats(p: Progress, level: Level) {
  const words = level.units.flatMap((u) => u.words)
  return {
    learned: words.filter((w) => wordState(p, w.en).level >= LEARNED).length,
    words: words.length,
    lessonsDone: level.lessons.filter((l) => lessonStats(p, l.id, l.questions.length).right === l.questions.length).length,
    lessons: level.lessons.length,
  }
}

export const setSettings = (p: Progress, s: Partial<Settings>, now = Date.now()): Progress => ({
  ...p,
  settings: { ...p.settings, ...s },
  settingsAt: now,
})

export const dueWords = (p: Progress, now = Date.now()) =>
  WORDS.filter((w) => {
    const s = p.words[w.en]
    return !!s && s.level >= LEARNED && (s.due ?? 0) <= now
  })

export const missedWords = (p: Progress) => WORDS.filter((w) => p.words[w.en]?.miss)

export const missedSentences = (p: Progress) => [...WORDS, ...SENTENCES].filter((w) => p.sentences[w.en]?.miss)

export const missedGrammar = (p: Progress) =>
  LESSONS.flatMap((lesson) => lesson.questions.flatMap((_, index) => (p.grammar[lesson.id]?.[index] === false ? [{ lesson, index }] : [])))

/** Everything marked "practise again". */
export const retryCount = (p: Progress) => missedWords(p).length + missedSentences(p).length + missedGrammar(p).length

export const starredWords = (p: Progress) => WORDS.filter((w) => isStarred(p, w.en))

/** Key of a saved sentence: its own id, or the word whose example it is. */
export const sentenceKey = (w: Word) => (w.en.includes('/') ? w.en : `ex/${w.en}`)

export const starredSentences = (p: Progress) => [...WORDS, ...SENTENCES].filter((w) => isStarred(p, sentenceKey(w)))

export const learnedCount = (p: Progress) => WORDS.filter((w) => wordState(p, w.en).level >= LEARNED).length

/** Share of learned words by difficulty, and the highest difficulty where at least half are learned (0 = none yet). */
export function vocabulary(p: Progress) {
  const shares = [1, 2, 3, 4].map((n) => {
    const words = UNITS.filter((u) => u.level === n).flatMap((u) => u.words)
    const learned = words.filter((w) => wordState(p, w.en).level >= LEARNED).length
    return { learned, total: words.length }
  })
  return { shares, grade: shares.findLastIndex((s) => s.learned * 2 >= s.total) + 1 }
}

export const grammarDone = (p: Progress) =>
  LESSONS.filter((l) => lessonStats(p, l.id, l.questions.length).right === l.questions.length).length

/** Share of right answers in percent, or null before the first answer. */
export function accuracy(p: Progress): number | null {
  const all = [...Object.values(p.words), ...Object.values(p.sentences)]
  const ok = all.reduce((s, x) => s + x.ok, 0)
  const total = ok + all.reduce((s, x) => s + x.no, 0)
  return total ? Math.round((ok / total) * 100) : null
}

/** Consecutive study days. Today not started yet does not break the streak. */
export function streak(p: Progress, now = Date.now()): number {
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  if (!p.days[dayKey(d.getTime())]) d.setDate(d.getDate() - 1)
  let n = 0
  while (p.days[dayKey(d.getTime())]) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

const pick = <T>(x: unknown, valid: (v: Record<string, unknown>) => boolean): Record<string, T> =>
  Object.fromEntries(Object.entries(isObj(x) ? x : {}).filter(([, v]) => isObj(v) && valid(v))) as Record<string, T>

const numbers = (x: unknown) =>
  Object.fromEntries(Object.entries(isObj(x) ? x : {}).filter(([, v]) => num(v))) as Record<string, number>

/** Turn anything read from storage or a backup file into safe data. Null = not our data. */
export function parseProgress(raw: unknown): Progress | null {
  if (!isObj(raw) || raw.v !== 1 || !isObj(raw.words) || !isObj(raw.days)) return null
  const base = emptyProgress()
  const s = isObj(raw.settings) ? raw.settings : {}
  const today = isObj(raw.today) ? raw.today : {}
  return {
    v: 1,
    words: pick(raw.words, (w) => num(w.level) && w.level >= 0 && w.level <= MAX_LEVEL && num(w.ok) && num(w.no) && num(w.last)),
    sentences: pick(raw.sentences, (x) => num(x.ok) && num(x.no)),
    grammar: pick(raw.grammar, (g) => Object.values(g).every((v) => typeof v === 'boolean')),
    tests: (Array.isArray(raw.tests) ? raw.tests : []).filter(
      (t) => isObj(t) && typeof t.unit === 'string' && num(t.at) && num(t.score) && num(t.total),
    ) as TestRecord[],
    match: numbers(raw.match),
    stars: numbers(raw.stars),
    sounds: pick(raw.sounds, (x) => num(x.ok) && num(x.no)),
    got: numbers(raw.got),
    days: numbers(raw.days),
    today: {
      day: typeof today.day === 'string' ? today.day : '',
      done: Object.fromEntries(Object.entries(isObj(today.done) ? today.done : {}).filter(([, v]) => typeof v === 'boolean')) as Record<string, boolean>,
    },
    settings: {
      level: num(s.level) && [1, 2, 3, 4].includes(s.level) ? s.level : base.settings.level,
      purposes: validPurposes(s.purposes).map((x) => x.id),
      goal: num(s.goal) && s.goal > 0 ? s.goal : base.settings.goal,
      pron: typeof s.pron === 'boolean' ? s.pron : base.settings.pron,
      sound: typeof s.sound === 'boolean' ? s.sound : base.settings.sound,
      fx: typeof s.fx === 'boolean' ? s.fx : base.settings.fx,
      voice: typeof s.voice === 'boolean' ? s.voice : base.settings.voice,
      outfit: Array.isArray(s.outfit) ? s.outfit.filter((x) => typeof x === 'string').slice(0, 10) : [],
      modes: Array.isArray(s.modes) ? s.modes.filter((x) => typeof x === 'string').slice(0, 20) : [],
    },
    settingsAt: num(raw.settingsAt) ? raw.settingsAt : 0,
  }
}

/** Everything that was studied, one key per word, sentence, question and test. Shows how much two copies have in common. */
export const itemKeys = (p: Progress) =>
  new Set([
    ...Object.keys(p.words).map((k) => `w/${k}`),
    ...Object.keys(p.sentences).map((k) => `s/${k}`),
    ...Object.entries(p.grammar).flatMap(([id, g]) => Object.keys(g).map((q) => `g/${id}/${q}`)),
    ...Object.keys(p.sounds).map((k) => `p/${k}`),
    ...p.tests.map((t) => `t/${t.unit}@${t.at}`),
  ])

export interface Joined {
  /** Items the other side did not have yet. */
  added: number
  /** Items both sides had: kept once. */
  same: number
}
export function compare(own: Set<string>, other: Set<string>): Joined {
  const same = [...own].filter((k) => other.has(k)).length
  return { added: own.size - same, same }
}

export const isEmpty = (p: Progress) => [p.days, p.words, p.stars, p.got].every((x) => Object.keys(x).length === 0)

function mergeBy<T>(a: Record<string, T>, b: Record<string, T>, pickOne: (x: T, y: T) => T): Record<string, T> {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? pickOne(out[k], v) : v
  return out
}

/**
 * Combine two copies that were both changed since they last matched.
 * For each item the copy with more answers wins, because it contains more study.
 */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const total = (x: { ok: number; no: number }) => x.ok + x.no
  const tests = new Map([...a.tests, ...b.tests].map((t) => [`${t.unit}@${t.at}`, t]))
  const newer = a.settingsAt >= b.settingsAt ? a : b
  return {
    v: 1,
    words: mergeBy(a.words, b.words, (x, y) => (total(x) === total(y) ? (x.last >= y.last ? x : y) : total(x) > total(y) ? x : y)),
    sentences: mergeBy(a.sentences, b.sentences, (x, y) => (total(x) >= total(y) ? x : y)),
    grammar: mergeBy(a.grammar, b.grammar, (x, y) => mergeBy(x, y, (m, n) => m || n)),
    tests: [...tests.values()].sort((x, y) => x.at - y.at).slice(-100),
    match: mergeBy(a.match, b.match, Math.min),
    stars: mergeBy(a.stars, b.stars, (x, y) => (Math.abs(x) >= Math.abs(y) ? x : y)),
    sounds: mergeBy(a.sounds, b.sounds, (x, y) => (total(x) >= total(y) ? x : y)),
    got: mergeBy(a.got, b.got, Math.min),
    days: mergeBy(a.days, b.days, Math.max),
    today:
      a.today.day === b.today.day
        ? { day: a.today.day, done: mergeBy(a.today.done, b.today.done, (x, y) => x && y) }
        : a.today.day > b.today.day
          ? a.today
          : b.today,
    settings: newer.settings,
    settingsAt: newer.settingsAt,
  }
}
