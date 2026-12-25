import { kindForLevel } from '../components/WordQuestion'
import { WordRun, type Step } from '../components/WordRun'
import { PATTERNS } from '../data/patterns'
import { patternSentences } from '../data/sentences'
import { UNITS, type Word } from '../data/words'
import { studyOrder } from '../lib/pick'
import { wordState } from '../lib/progress'
import { getProgress } from '../lib/store'

const ROUTINE_WORDS = 8
const ROUTINE_SENTENCES = 2

const poolFor = (w: Word) => UNITS.find((u) => u.words.includes(w))?.words ?? []

const kindFor = (w: Word) => kindForLevel(wordState(getProgress(), w.en).level)

/** Pattern sentences of the learner's level, missed ones first and then the least practised. */
function routineSentences(): Step[] {
  const p = getProgress()
  const need = (w: Word) => (p.sentences[w.en]?.miss ? -1 : (p.sentences[w.en]?.ok ?? 0))
  return PATTERNS.filter((x) => x.level === p.settings.level)
    .flatMap(patternSentences)
    .sort((a, b) => need(a) - need(b))
    .slice(0, ROUTINE_SENTENCES)
    .map((word) => ({ word, kind: 'order' }))
}

const routineSteps = (): Step[] => [
  ...studyOrder(getProgress(), Date.now())
    .slice(0, ROUTINE_WORDS)
    .map((word): Step => ({ word, kind: kindFor(word) })),
  ...routineSentences(),
]

export const Routine = () => <WordRun title="오늘의 루틴" back="#/" makeSteps={routineSteps} pool={poolFor} copy />

/** The single question of a notification, which asked for the English word. */
export const NotifiedQuiz = ({ word }: { word: Word }) => (
  <WordRun
    title="알림 퀴즈"
    back="#/"
    makeSteps={() => [{ word, kind: wordState(getProgress(), word.en).level < 2 ? 'ko-en' : 'spell' }]}
    pool={poolFor}
    copy
    more={
      <a className="btn" href="#/routine">
        10문제 더 풀기
      </a>
    }
  />
)
