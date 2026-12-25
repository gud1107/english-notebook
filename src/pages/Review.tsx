import { Speaker } from '../components/ui'
import { WordRun, type Step } from '../components/WordRun'
import { UNITS, type Word } from '../data/words'
import { favorPurposes } from '../lib/pick'
import { dueWords, missedWords, wordState, type Progress } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { getProgress, useProgress } from '../lib/store'

const LIMIT = 20

const reviewWords = (p: Progress) => [...new Set([...missedWords(p), ...dueWords(p)])]

const makeSteps = (): Step[] => {
  const p = getProgress()
  return shuffle(favorPurposes(reviewWords(p), p).slice(0, LIMIT)).map((word) => ({
    word,
    kind: wordState(p, word.en).level < 2 ? 'ko-en' : 'spell',
  }))
}

const poolFor = (w: Word) => UNITS.find((u) => u.words.includes(w))!.words

export function ReviewSession() {
  return <WordRun title="복습" back="#/review" makeSteps={makeSteps} pool={poolFor} copy />
}

export function Review() {
  const p = useProgress()
  const missed = missedWords(p)
  const due = dueWords(p)
  const total = reviewWords(p).length

  return (
    <>
      <h1>복습</h1>
      {total === 0 ? (
        <div className="empty-state">
          <p>지금 복습할 단어가 없어요. 틀린 단어와, 익힌 뒤 시간이 지난 단어가 여기에 모여요.</p>
          <a className="btn primary" href="#/">
            단어 공부하러 가기
          </a>
        </div>
      ) : (
        <>
          <p className="lead">틀린 단어와 잊어버릴 때가 된 단어 {total}개가 기다리고 있어요.</p>
          <a className="btn primary" href="#/review/go">
            {Math.min(total, LIMIT)}개 복습 시작하기
          </a>
          <WordGroup title="틀린 단어" words={missed} />
          <WordGroup title="다시 볼 때가 된 단어" words={due} />
        </>
      )}
    </>
  )
}

function WordGroup({ title, words }: { title: string; words: Word[] }) {
  if (!words.length) return null
  return (
    <>
      <h2>
        {title} {words.length}개
      </h2>
      <ul className="words compact">
        {words.map((w) => (
          <li key={w.en}>
            <Speaker text={w.en} />
            <div className="word">
              <b lang="en">{w.en}</b>
              <span className="ko">{w.ko}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
