import type { Kind } from '../components/WordQuestion'
import { WordRun, type Step } from '../components/WordRun'
import { UNITS, type Word } from '../data/words'
import { wordGroups } from '../lib/pick'
import { wordState } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { getProgress } from '../lib/store'

const ROUTINE_LENGTH = 10

const poolFor = (w: Word) => UNITS.find((u) => u.words.includes(w))!.words

const kindFor = (w: Word): Kind => {
  const { level } = wordState(getProgress(), w.en)
  return level === 0 ? 'en-ko' : level === 1 ? 'ko-en' : 'spell'
}

const routineSteps = (): Step[] => {
  const words = [...new Set(wordGroups(getProgress(), Date.now()).flatMap(shuffle))].slice(0, ROUTINE_LENGTH)
  return words.map((word) => ({ word, kind: kindFor(word) }))
}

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
