import { binaryInlined } from 'harper.js/binaryInlined'
import { Dialect, LocalLinter } from 'harper.js'
import dictionary from 'dictionary-en'
import nspell from 'nspell'
import { describe, expect, it } from 'vitest'
import { fillBlank, LESSONS } from '../src/data/grammar'
import { UNITS, WORDS } from '../src/data/words'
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
  ...LESSONS.flatMap((l) => [
    ...l.examples.map(([en]) => en),
    l.mistake[1],
    ...l.questions.flatMap((q) => [q.a, ...(q.alt ?? [])].map((a) => fillBlank(q.q, a))),
  ]),
]

describe('words', () => {
  it('has units of 10 words with unique ids', () => {
    expect(UNITS).toHaveLength(64)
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
