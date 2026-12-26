import { binaryInlined } from 'harper.js/binaryInlined'
import { Dialect, LocalLinter } from 'harper.js'
import dictionary from 'dictionary-en'
import nspell from 'nspell'
import { describe, expect, it } from 'vitest'
import { fillBlank, LESSONS } from '../src/data/grammar'
import { PATTERNS } from '../src/data/patterns'
import { SENTENCES } from '../src/data/sentences'
import { SOUNDS } from '../src/data/sounds'
import { SYNONYMS } from '../src/data/synonyms'
import { TALKS } from '../src/data/talks'
import { LESSON_USES, PATTERN_USES, TALK_USES, UNIT_USES, wordUse } from '../src/data/uses'
import { UNITS, WORDS } from '../src/data/words'
import { checkNeeds } from '../src/lib/grade'
import { splitExample } from '../src/lib/quiz'

const spell = nspell(dictionary as never)
// Proper names that a dictionary does not list.
const NAMES = new Set(['Mina', 'Busan', 'Seoul'])
// Correct sentences that Harper flags by mistake (time words, "has long", "very cold", "he your").
// Each one was read by hand and also passes LanguageTool.
const FALSE_ALARMS = new Set([
  'I was busy yesterday.',
  'My birthday is next month.',
  'The milk is very cold.',
  'It is very cold today.',
  'She has long hair.',
  'The bus is late today.',
  'The weather is nice today.',
  'The rabbit has long ears.',
  'Is he your brother?',
  'Are they your children?',
  'I was sick yesterday.',
  'I was tired yesterday.',
  'The children were happy yesterday.',
  'She has many books.',
  'The assignment is due tomorrow.',
])

const sentences = [
  ...WORDS.map((w) => w.ex),
  ...SENTENCES.map((s) => s.ex),
  ...TALKS.flatMap((t) => [...t.turns.map((x) => x.them[0]), t.end[0]]),
  ...LESSONS.flatMap((l) => [
    ...l.examples.map(([en]) => en),
    l.mistake[1],
    ...l.questions.flatMap((q) => [q.a, ...(q.alt ?? [])].map((a) => fillBlank(q.q, a))),
  ]),
]

describe('words', () => {
  it('has units of 10 words with unique ids', () => {
    expect(UNITS).toHaveLength(71)
    for (const u of UNITS) expect(u.words, u.id).toHaveLength(10)
    expect(new Set(UNITS.map((u) => u.id)).size).toBe(UNITS.length)
    expect(new Set(WORDS.map((w) => w.en.toLowerCase())).size).toBe(WORDS.length)
  })

  it('has no two words with the same meaning, so every quiz has one answer', () => {
    expect(new Set(WORDS.map((w) => w.ko)).size).toBe(WORDS.length)
  })

  it('spells every word correctly', () => {
    expect(WORDS.map((w) => w.en).filter((w) => !spell.correct(w))).toEqual([])
  })

  it('uses each word in its own example sentence', () => {
    expect(WORDS.filter((w) => !splitExample(w)[1]).map((w) => w.en)).toEqual([])
  })
})

describe('sentences', () => {
  it('spells every word in every sentence correctly', () => {
    const bad = sentences.flatMap((s) =>
      (s.match(/[A-Za-z']+/g) ?? []).filter((w) => !NAMES.has(w) && !spell.correct(w)).map((w) => `${w} ← ${s}`),
    )
    expect(bad).toEqual([])
  })

  it('starts with a capital letter and ends with punctuation', () => {
    expect(sentences.filter((s) => !/^[A-Z].*[.?!]$/.test(s) || /\s{2}/.test(s))).toEqual([])
  })

  it('passes the grammar checker', async () => {
    const linter = new LocalLinter({ binary: binaryInlined, dialect: Dialect.American })
    await linter.setup()
    const bad: string[] = []
    for (const s of new Set(sentences)) {
      if (FALSE_ALARMS.has(s)) continue
      for (const lint of await linter.lint(s))
        if (!NAMES.has(lint.get_problem_text())) bad.push(`${s} → ${lint.lint_kind()}: ${lint.message()}`)
    }
    expect(bad).toEqual([])
  }, 120_000)
})

describe('patterns, conversations and sounds', () => {
  it('has unique ids, sentences and complete sets', () => {
    expect(new Set(SENTENCES.map((s) => s.en)).size).toBe(SENTENCES.length)
    for (const p of PATTERNS) expect(p.items, p.id).toHaveLength(5)
    expect([1, 2, 3, 4].map((n) => PATTERNS.filter((p) => p.level === n).length)).toEqual([6, 6, 6, 6])
    const all = PATTERNS.flatMap((p) => p.items.map(([en]) => en))
    expect(new Set(all).size).toBe(all.length)
  })
  it('accepts every model answer in a conversation', () => {
    for (const t of TALKS) for (const x of t.turns) expect(checkNeeds(x.model[0], x.need).filter((n) => !n.ok), x.model[0]).toEqual([])
  })
  it('does not accept an empty or unrelated answer', () => {
    for (const t of TALKS) for (const x of t.turns) for (const bad of ['', 'banana']) expect(checkNeeds(bad, x.need).every((n) => n.ok), x.goal).toBe(false)
  })
  it('spells the sound pairs correctly', () => {
    for (const s of SOUNDS) for (const [a, , b] of s.pairs) expect([a, b].filter((w) => !spell.correct(w))).toEqual([])
  })
})

describe('uses', () => {
  const all = [UNIT_USES, LESSON_USES, PATTERN_USES, TALK_USES]
  it('tells for every unit, lesson, pattern and conversation where it helps', () => {
    expect(all.map((x) => Object.keys(x).sort())).toEqual([UNITS, LESSONS, PATTERNS, TALKS].map((list) => list.map((x) => x.id).sort()))
    const texts = all.flatMap((x) => Object.values(x))
    expect(texts.filter((t) => !t.endsWith('때'))).toEqual([])
    expect(new Set(texts).size).toBe(texts.length)
  })
  it('finds the use of every word and practice sentence', () => {
    expect([...WORDS, ...SENTENCES].filter((w) => !wordUse(w)?.text).map((w) => w.en)).toEqual([])
  })
  it('does not give away an answer', () => {
    expect(all.flatMap((x) => Object.values(x)).filter((t) => /[A-Za-z]/.test(t.replace('API', '')))).toEqual([])
    // "전화하다" is given away by "전화" as well.
    const meanings = (ko: string) => ko.replace(/\(.*?\)/g, '').split(',').map((x) => x.trim().replace(/(하다|되다|한|된|하는)$/, '')).filter((x) => x.length > 1)
    expect(UNITS.flatMap((u) => u.words.flatMap((w) => meanings(w.ko).filter((m) => UNIT_USES[u.id].includes(m)).map((m) => `${u.id}: ${m}`)))).toEqual([])
  })
})

describe('synonyms', () => {
  it('belong to a word of the course, are spelled correctly and are not the answer itself', () => {
    const byId = new Map(WORDS.map((w) => [w.en, w]))
    for (const [word, list] of Object.entries(SYNONYMS)) {
      expect(byId.has(word), word).toBe(true)
      expect(new Set([word, ...(byId.get(word)!.alt ?? []), ...list]).size, word).toBe(1 + (byId.get(word)!.alt?.length ?? 0) + list.length)
      expect(list.flatMap((s) => s.split(' ')).filter((s) => !spell.correct(s))).toEqual([])
    }
  })
})

describe('grammar questions', () => {
  const all = LESSONS.flatMap((l) => l.questions.map((q) => ({ id: l.id, ...q })))

  it('has 8 questions per lesson, each with exactly one blank', () => {
    for (const l of LESSONS) expect(l.questions, l.id).toHaveLength(8)
    expect(all.filter((q) => q.q.split('___').length !== 2)).toEqual([])
  })

  it('offers the answer exactly once among distinct options', () => {
    for (const q of all) {
      if (!q.options) continue
      expect(new Set(q.options).size, q.q).toBe(3)
      expect(q.options.filter((o) => o === q.a), q.q).toHaveLength(1)
    }
  })
})
