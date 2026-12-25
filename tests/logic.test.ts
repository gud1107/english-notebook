import { wordGroups } from '../src/lib/pick'
import { describe, expect, it } from 'vitest'
import { LESSONS } from '../src/data/grammar'
import { LEVELS } from '../src/data/levels'
import { UNITS } from '../src/data/words'
import { grade, hasHangul } from '../src/lib/grade'
import {
  answerGrammar, answerWord, dueWords, emptyProgress, mergeProgress, missedWords, parseProgress, setSettings,
  streak, unitStats, wordState,
} from '../src/lib/progress'
import { choicesFor, scramble } from '../src/lib/quiz'

const DAY = 86_400_000
const NOW = new Date(2026, 0, 10, 12).getTime()

describe('grade', () => {
  it('requires exact spelling', () => {
    expect(grade('friend', 'friend').ok).toBe(true)
    for (const wrong of ['freind', 'frend', 'friends', 'friendd', '', 'fri end']) expect(grade(wrong, 'friend').ok, wrong).toBe(false)
  })
  it('forgives case, outer spaces and final punctuation only', () => {
    expect(grade(' monday ', 'Monday')).toMatchObject({ ok: true, note: 'case' })
    expect(grade('Hello!', 'hello').ok).toBe(true)
    expect(grade('don’t', "don't").ok).toBe(true)
    expect(grade('dont', "don't").ok).toBe(false)
  })
  it('accepts other correct spellings with a note', () => {
    expect(grade('grey', 'gray', ['grey'])).toMatchObject({ ok: true, note: 'alt' })
  })
  it('points at the wrong letters', () => {
    const g = grade('wensday', 'Wednesday')
    expect(g.answer.filter((m) => !m.ok).map((m) => m.ch)).toEqual(['d', 'e'])
    expect(g.typed.every((m) => m.ok)).toBe(true)
  })
  it('detects the Korean keyboard', () => {
    expect(hasHangul('ㅗ디ㅣㅐ')).toBe(true)
    expect(hasHangul('hello')).toBe(false)
  })
})

describe('progress', () => {
  it('needs spelling, not just multiple choice, to learn a word', () => {
    let p = emptyProgress()
    for (let i = 0; i < 5; i++) p = answerWord(p, 'hello', true, 'choice', NOW)
    expect(wordState(p, 'hello').level).toBe(2)
    p = answerWord(p, 'hello', true, 'spell', NOW)
    expect(wordState(p, 'hello')).toMatchObject({ level: 3, due: NOW + DAY })
  })
  it('only lengthens the review gap when a review was due', () => {
    let p = emptyProgress()
    for (let i = 0; i < 6; i++) p = answerWord(p, 'hello', true, 'spell', NOW)
    expect(wordState(p, 'hello').level).toBe(3)
    expect(dueWords(p, NOW)).toHaveLength(0)
    expect(dueWords(p, NOW + DAY).map((w) => w.en)).toEqual(['hello'])
    p = answerWord(p, 'hello', true, 'spell', NOW + DAY)
    expect(wordState(p, 'hello')).toMatchObject({ level: 4, due: NOW + 4 * DAY })
  })
  it('collects missed words until they are answered correctly', () => {
    let p = answerWord(emptyProgress(), 'cat', false, 'spell', NOW)
    expect(missedWords(p).map((w) => w.en)).toEqual(['cat'])
    p = answerWord(p, 'cat', true, 'choice', NOW)
    expect(missedWords(p)).toEqual([])
  })
  it('reaches 100% only when all ten words are learned', () => {
    let p = emptyProgress()
    for (const w of UNITS[0].words) for (let i = 0; i < 3; i++) p = answerWord(p, w.en, true, 'spell', NOW)
    expect(unitStats(p, UNITS[0])).toEqual({ learned: 10, total: 10, pct: 100 })
  })
  it('counts the streak and keeps it alive until today is over', () => {
    let p = emptyProgress()
    for (const d of [1, 2, 3, 5]) p = answerGrammar(p, 'g01', 0, true, NOW - d * DAY)
    expect(streak(p, NOW)).toBe(3)
    expect(streak(answerGrammar(p, 'g01', 1, true, NOW), NOW)).toBe(4)
  })
  it('survives a save and load round trip', () => {
    const p = answerGrammar(answerWord(emptyProgress(), 'dog', true, 'spell', NOW), 'g02', 3, false, NOW)
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p)
  })
  it('rejects foreign files and drops damaged entries', () => {
    for (const bad of [null, 1, [], {}, { v: 2, words: {}, days: {} }]) expect(parseProgress(bad)).toBeNull()
    const p = parseProgress({ v: 1, words: { dog: { level: 'x' }, cat: null }, days: { a: 'b' }, tests: [null] })
    expect(p).toEqual(emptyProgress())
  })
})

describe('quiz', () => {
  it('offers four different choices including the answer', () => {
    const pool = UNITS[0].words
    for (const w of pool) {
      const c = choicesFor(w, pool)
      expect(new Set(c.map((x) => x.ko)).size).toBe(4)
      expect(c).toContain(w)
    }
  })
  it('never shows a sentence already in order', () => {
    for (const w of UNITS.flatMap((u) => u.words)) {
      const s = scramble(w.ex)
      expect(s.join(' ')).not.toBe(w.ex)
      expect([...s].sort()).toEqual(w.ex.split(' ').sort())
    }
  })
})

describe('levels', () => {
  it('puts every unit and lesson in exactly one level', () => {
    expect(LEVELS.flatMap((l) => l.units)).toEqual(UNITS)
    expect(LEVELS.flatMap((l) => l.lessons)).toEqual(LESSONS)
    expect(LEVELS.map((l) => l.n)).toEqual([1, 2, 3, 4])
  })
  it('falls back to level 1 for old saves and nonsense', () => {
    const old = { ...emptyProgress(), settings: { goal: 30 } }
    expect(parseProgress(old)!.settings).toMatchObject({ level: 1, goal: 30 })
    expect(parseProgress({ ...old, settings: { level: 9 } })!.settings.level).toBe(1)
  })
})

describe('merging two devices', () => {
  const phone = answerGrammar(answerWord(answerWord(emptyProgress(), 'dog', true, 'spell', NOW), 'dog', true, 'spell', NOW), 'g01', 0, true, NOW)
  const laptop = answerWord(answerWord(emptyProgress(), 'cat', true, 'spell', NOW), 'dog', true, 'choice', NOW + 5)

  it('keeps study from both and prefers the copy with more answers', () => {
    const m = mergeProgress(phone, laptop)
    expect(m.words.cat.level).toBe(1)
    expect(m.words.dog.level).toBe(2)
    expect(m.grammar.g01).toEqual({ 0: true })
    expect(m.days).toEqual({ '2026-01-10': 3 })
  })
  it('gives the same result in either order and when repeated', () => {
    const m = mergeProgress(phone, laptop)
    expect(mergeProgress(laptop, phone)).toEqual(m)
    expect(mergeProgress(m, laptop)).toEqual(m)
  })
  it('uses the most recently changed settings', () => {
    const a = setSettings(phone, { level: 3 }, NOW)
    const b = setSettings(laptop, { level: 2 }, NOW + 1)
    expect(mergeProgress(a, b).settings.level).toBe(2)
  })
})

it('notifications and the level screens agree on the words of a level', () => {
  for (const level of LEVELS) {
    const all = wordGroups({ settings: { level: level.n } }, 0).at(-1)
    expect(all).toEqual(level.units.flatMap((u) => u.words))
  }
})
