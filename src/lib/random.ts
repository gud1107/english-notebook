import type { Kind } from '../components/WordQuestion'
import type { Step } from '../components/WordRun'
import { LEVELS } from '../data/levels'
import { PATTERNS } from '../data/patterns'
import { patternSentences } from '../data/sentences'
import { UNITS, type Word } from '../data/words'
import type { Progress } from './progress'
import { shuffle } from './quiz'
import { canSpeak } from './speech'

/** Half words, a quarter sentences, a quarter grammar. */
const WORDS_UNTIL = 0.5
const SENTENCES_UNTIL = 0.75

const NEW_WORD: Kind[] = ['en-ko', 'ko-en', 'cloze']
/** Nobody can spell a word they have never seen, so these are only for words that were met before. */
const KNOWN_WORD: Kind[] = [...NEW_WORD, 'spell', ...(canSpeak ? (['listen'] as const) : [])]
const SENTENCE: Kind[] = canSpeak ? ['order', 'hear'] : ['order']

const oneOf = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/** Any content and any kind of question up to the learner's level, without looking at what is due or comes next. */
export function randomSteps(p: Progress, count: number): Step[] {
  const { level } = p.settings
  const words = shuffle(UNITS.filter((u) => u.level <= level).flatMap((u) => u.words))
  const sentences = shuffle<Word>([...words, ...PATTERNS.filter((x) => x.level <= level).flatMap(patternSentences)])
  const grammar = shuffle(
    LEVELS.filter((l) => l.n <= level).flatMap((l) => l.lessons.flatMap((lesson) => lesson.questions.map((_, index) => ({ lesson, index })))),
  )
  return Array.from({ length: count }, (): Step => {
    const r = Math.random()
    if (r < WORDS_UNTIL) {
      const word = words.pop()!
      return { word, kind: oneOf(p.words[word.en] ? KNOWN_WORD : NEW_WORD) }
    }
    if (r < SENTENCES_UNTIL) return { word: sentences.pop()!, kind: oneOf(SENTENCE) }
    return grammar.pop()!
  })
}
