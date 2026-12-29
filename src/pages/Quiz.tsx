import { useState } from 'react'
import { kindForLevel } from '../components/WordQuestion'
import { WordRun, type Step } from '../components/WordRun'
import { PATTERNS } from '../data/patterns'
import { patternSentences } from '../data/sentences'
import { UNITS, type Word } from '../data/words'
import { studyOrder } from '../lib/pick'
import { wordState } from '../lib/progress'
import { randomSteps } from '../lib/random'
import { getProgress } from '../lib/store'

const ROUTINE_WORDS = 8
const ROUTINE_SENTENCES = 2
const RANDOM_QUESTIONS = 10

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

/** No plan: words, sentences and grammar mixed at random. */
export function RandomRun() {
  const [round, setRound] = useState(0)
  return (
    <WordRun
      key={round}
      title="랜덤으로 풀기"
      back="#/"
      makeSteps={() => randomSteps(getProgress(), RANDOM_QUESTIONS)}
      // Asked for other questions, so nothing below the chosen level any more.
      renew={(count) => randomSteps(getProgress(), count, true)}
      pool={poolFor}
      copy
      more={
        <button type="button" className="btn" onClick={() => setRound(round + 1)}>
          랜덤 {RANDOM_QUESTIONS}문제 더 풀기
        </button>
      }
    />
  )
}

/** The single question of a notification, which asked for the English word. */
export const NotifiedQuiz = ({ word }: { word: Word }) => (
  <WordRun
    fixed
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
