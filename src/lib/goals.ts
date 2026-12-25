import { LESSONS } from '../data/grammar'
import { PATTERNS } from '../data/patterns'
import { patternSentences, talkSentence } from '../data/sentences'
import { SOUNDS } from '../data/sounds'
import { TALKS, type Talk } from '../data/talks'
import type { Pattern } from '../data/patterns'
import { grammarDone, learnedCount, setSettings, type Progress } from './progress'

/** Sentences of a pattern or conversation that were answered right at least once. */
export const patternDone = (p: Progress, x: Pattern) => patternSentences(x).filter((s) => p.sentences[s.en]?.ok).length
export const talkDone = (p: Progress, t: Talk) => t.turns.filter((_, i) => p.sentences[talkSentence(t, i).en]?.ok).length

const answers = (p: Progress) => Object.values(p.days).reduce((s, n) => s + n, 0)

/** The longest run of study days so far. */
export function bestStreak(p: Progress): number {
  const days = Object.keys(p.days)
    .map((k) => Math.round(Date.parse(`${k}T00:00:00Z`) / 86_400_000))
    .sort((a, b) => a - b)
  let best = 0
  let run = 0
  days.forEach((d, i) => {
    run = i && d === days[i - 1] + 1 ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

export interface Badge {
  id: string
  name: string
  about: string
  goal: number
  reward: number
  value: (p: Progress) => number
}

const steps = (id: string, value: Badge['value'], rows: [goal: number, reward: number, name: string, about: string][]): Badge[] =>
  rows.map(([goal, reward, name, about]) => ({ id: `${id}${goal}`, goal, reward, name, about, value }))

const perfectTests = (p: Progress) => p.tests.filter((t) => t.score === t.total).length

export const BADGES: Badge[] = [
  ...steps('streak', bestStreak, [
    [3, 20, '작심삼일 돌파', '3일 연속 공부하기'],
    [7, 50, '일주일 개근', '7일 연속 공부하기'],
    [30, 150, '한 달 개근', '30일 연속 공부하기'],
    [100, 400, '백일 개근', '100일 연속 공부하기'],
  ]),
  ...steps('words', learnedCount, [
    [10, 20, '첫 단어장', '단어 10개 익히기'],
    [50, 50, '단어 수집가', '단어 50개 익히기'],
    [200, 120, '단어 부자', '단어 200개 익히기'],
    [500, 300, '걸어 다니는 사전', '단어 500개 익히기'],
  ]),
  ...steps('answers', answers, [
    [100, 20, '백 문제', '문제 100개 풀기'],
    [1000, 100, '천 문제', '문제 1,000개 풀기'],
    [5000, 300, '오천 문제', '문제 5,000개 풀기'],
  ]),
  ...steps('grammar', grammarDone, [
    [3, 40, '문법 입문', '문법 3강 끝내기'],
    [LESSONS.length, 300, '문법 완주', '모든 문법 끝내기'],
  ]),
  ...steps('test', perfectTests, [
    [1, 30, '첫 만점', '묶음 테스트에서 만점 받기'],
    [10, 150, '만점 단골', '묶음 테스트에서 만점 10번 받기'],
  ]),
  ...steps('pattern', (p) => PATTERNS.filter((x) => patternDone(p, x) === x.items.length).length, [
    [3, 30, '패턴 시작', '표현 패턴 3개 끝내기'],
    [PATTERNS.length, 250, '패턴 완주', '모든 표현 패턴 끝내기'],
  ]),
  ...steps('talk', (p) => TALKS.filter((t) => talkDone(p, t) === t.turns.length).length, [
    [1, 30, '첫 대화', '실전 회화 하나 끝내기'],
    [TALKS.length, 250, '회화 완주', '모든 실전 회화 끝내기'],
  ]),
  ...steps('sound', (p) => SOUNDS.filter((s) => p.sounds[s.id]).length, [
    [SOUNDS.length, 40, '귀가 트이다', '발음 진단 끝까지 하기'],
  ]),
]

export type Slot = 'back' | 'neck' | 'face' | 'head' | 'side'
export interface Item {
  id: string
  slot: Slot
  name: string
  price: number
}

export const SLOTS: [Slot, string][] = [['head', '머리'], ['face', '얼굴'], ['neck', '목'], ['side', '손'], ['back', '배경']]
export const ITEMS: Item[] = [
  { id: 'ribbon', slot: 'head', name: '리본', price: 30 },
  { id: 'cap', slot: 'head', name: '모자', price: 60 },
  { id: 'grad', slot: 'head', name: '학사모', price: 150 },
  { id: 'crown', slot: 'head', name: '왕관', price: 400 },
  { id: 'glasses', slot: 'face', name: '안경', price: 40 },
  { id: 'shades', slot: 'face', name: '선글라스', price: 90 },
  { id: 'scarf', slot: 'neck', name: '목도리', price: 50 },
  { id: 'tie', slot: 'neck', name: '넥타이', price: 80 },
  { id: 'book', slot: 'side', name: '책', price: 40 },
  { id: 'coffee', slot: 'side', name: '커피', price: 70 },
  { id: 'balloon', slot: 'side', name: '풍선', price: 100 },
  { id: 'sky', slot: 'back', name: '맑은 하늘', price: 60 },
  { id: 'night', slot: 'back', name: '별밤', price: 180 },
]

/** Studying gives gems: one for every five answers, and ten more for a day with 20 answers. */
const dayGems = (n: number) => Math.floor(Math.min(n, 100) / 5) + (n >= 20 ? 10 : 0)

export const hasBadge = (p: Progress, b: Badge) => !!p.got[`badge/${b.id}`]
export const canClaim = (p: Progress, b: Badge) => !hasBadge(p, b) && b.value(p) >= b.goal
export const ownsItem = (p: Progress, x: Item) => !!p.got[`item/${x.id}`]

/**
 * Worked out from the study record instead of being stored, so devices never disagree.
 * Buying on two devices while offline could cost more than there is, hence the floor.
 */
export function gems(p: Progress): number {
  const earned = Object.values(p.days).reduce((s, n) => s + dayGems(n), 0)
  const rewards = BADGES.filter((b) => hasBadge(p, b)).reduce((s, b) => s + b.reward, 0)
  const spent = ITEMS.filter((x) => ownsItem(p, x)).reduce((s, x) => s + x.price, 0)
  return Math.max(0, earned + rewards - spent)
}

const get = (p: Progress, key: string, now: number): Progress => ({ ...p, got: { ...p.got, [key]: now } })

export const claim = (p: Progress, b: Badge, now = Date.now()): Progress => (canClaim(p, b) ? get(p, `badge/${b.id}`, now) : p)

export const worn = (p: Progress) => ITEMS.filter((x) => p.settings.outfit.includes(x.id) && ownsItem(p, x))

/** Puts an owned item on, or takes it off. One item for each place. */
export function wear(p: Progress, x: Item, now = Date.now()): Progress {
  if (!ownsItem(p, x)) return p
  const on = worn(p)
  const others = on.filter((y) => y.slot !== x.slot)
  return setSettings(p, { outfit: (on.includes(x) ? others : [...others, x]).map((y) => y.id) }, now)
}

export const buy = (p: Progress, x: Item, now = Date.now()): Progress =>
  ownsItem(p, x) || gems(p) < x.price ? p : wear(get(p, `item/${x.id}`, now), x, now)
