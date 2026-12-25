import { PATTERNS, type Pattern } from './patterns'
import { TALKS, type Talk } from './talks'
import type { Word } from './words'

/** A practice sentence in the shape of a word, so that every sentence exercise works with it. `en` is its id. */
const sentence = (id: string, [ex, exKo]: [string, string]): Word => ({ en: id, ko: exKo, pron: '', ex, exKo })

export const patternSentences = (p: Pattern) => p.items.map((x, i) => sentence(`pattern/${p.id}/${i}`, x))
export const talkSentence = (t: Talk, turn: number) => sentence(`talk/${t.id}/${turn}`, t.turns[turn].model)

/** Sentences that do not belong to a word. */
export const SENTENCES: Word[] = [
  ...PATTERNS.flatMap(patternSentences),
  ...TALKS.flatMap((t) => t.turns.map((_, i) => talkSentence(t, i))),
]
