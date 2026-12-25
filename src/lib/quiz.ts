import type { Word } from '../data/words'

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** The answer plus three other words from the pool, in random order. */
export const choicesFor = (word: Word, pool: readonly Word[]): Word[] =>
  shuffle([word, ...shuffle(pool.filter((w) => w.en !== word.en)).slice(0, 3)])

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Split the example sentence around the word so that it can be blanked or highlighted. */
export function splitExample(w: Word): [before: string, word: string, after: string] {
  const m = new RegExp(`\\b${escape(w.en)}\\b`, 'i').exec(w.ex)
  if (!m) return [w.ex, '', '']
  return [w.ex.slice(0, m.index), m[0], w.ex.slice(m.index + m[0].length)]
}

/** Sentence tiles in an order that is never already solved. */
export function scramble(sentence: string): string[] {
  const words = sentence.split(' ')
  let out = shuffle(words)
  for (let i = 0; i < 20 && out.join(' ') === sentence; i++) out = shuffle(words)
  return out
}
