import { Bookmark } from '../components/Bookmark'
import { Star } from '../components/Feedback'
import { Speaker } from '../components/ui'
import { kindForLevel } from '../components/WordQuestion'
import { WordRun, type Step } from '../components/WordRun'
import { fillBlank } from '../data/grammar'
import { UNITS, type Word } from '../data/words'
import { favorPurposes } from '../lib/pick'
import {
  dueWords, missedGrammar, missedSentences, missedWords, retryCount, sentenceKey, starredSentences, starredWords, wordState, type Progress,
} from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { getProgress, useProgress } from '../lib/store'

const LIMIT = 20

/** Due words that are not already in the "practise again" list. */
const onlyDue = (p: Progress) => dueWords(p).filter((w) => !p.words[w.en].miss)

/** Missed questions of every kind first, then words that are due. */
const makeSteps = (): Step[] => {
  const p = getProgress()
  const ask = (word: Word): Step => ({ word, kind: wordState(p, word.en).level < 2 ? 'ko-en' : 'spell' })
  const missed = shuffle<Step>([
    ...missedWords(p).map(ask),
    ...missedSentences(p).map((word): Step => ({ word, kind: 'order' })),
    ...missedGrammar(p),
  ])
  return shuffle([...missed, ...favorPurposes(onlyDue(p), p).map(ask)].slice(0, LIMIT))
}

const savedSteps = (): Step[] => {
  const p = getProgress()
  return shuffle<Step>([
    ...starredWords(p).map((word): Step => ({ word, kind: kindForLevel(wordState(p, word.en).level) })),
    ...starredSentences(p).map((word): Step => ({ word, kind: 'order' })),
  ]).slice(0, LIMIT)
}

const poolFor = (w: Word) => UNITS.find((u) => u.words.includes(w))?.words ?? []

export const ReviewSession = () => <WordRun title="복습" back="#/review" makeSteps={makeSteps} pool={poolFor} copy />

export const SavedSession = () => <WordRun title="내 단어장" back="#/review" makeSteps={savedSteps} pool={poolFor} copy />

export function Review() {
  const p = useProgress()
  const retry = retryCount(p)
  const due = onlyDue(p)
  const total = retry + due.length
  const saved = starredWords(p)
  const savedSentences = starredSentences(p)
  const savedCount = saved.length + savedSentences.length
  const sentences = missedSentences(p).map((w) => [w.ex, w.exKo])
  const grammar = missedGrammar(p).map(({ lesson, index }) => {
    const q = lesson.questions[index]
    return [fillBlank(q.q, q.a), q.ko]
  })

  return (
    <>
      <h1>복습</h1>
      {total === 0 ? (
        <div className="empty-state panel">
          <p>지금 복습할 문제가 없어요. 틀린 문제와, 익힌 뒤 시간이 지난 단어가 여기에 모여요.</p>
          <a className="btn primary" href="#/">
            단어 공부하러 가기
          </a>
        </div>
      ) : (
        <section className="review-start panel">
          <p className="review-count">
            <Star />
            {retry > 0 && (
              <span>
                다시 연습할 문제 <b>{retry}개</b>
              </span>
            )}
            {due.length > 0 && (
              <span>
                잊기 전에 볼 단어 <b>{due.length}개</b>
              </span>
            )}
          </p>
          <p className="sub">틀린 문제는 다음에 한 번에 맞히면 이 목록에서 빠져요.</p>
          <a className="btn primary wide" href="#/review/go">
            {Math.min(total, LIMIT)}문제 복습 시작하기
          </a>
        </section>
      )}
      <WordGroup title="틀린 단어" words={missedWords(p)} />
      <SentenceGroup title="틀린 문장" items={sentences} />
      <SentenceGroup title="틀린 문법" items={grammar} />
      <WordGroup title="다시 볼 때가 된 단어" words={due} />

      <h2>내 단어장 {savedCount > 0 && `${savedCount}개`}</h2>
      {savedCount === 0 ? (
        <p className="sub">단어나 문장 옆의 책갈피를 누르면 여기에 모여요. 담은 단어는 루틴과 알림에 먼저 나와요.</p>
      ) : (
        <>
          <a className="btn" href="#/review/saved">
            내 단어장으로 연습하기
          </a>
          {saved.length > 0 && <Words words={saved} />}
          {savedSentences.length > 0 && <Sentences items={savedSentences.map((w) => ({ en: w.ex, ko: w.exKo, saved: sentenceKey(w) }))} />}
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
      <Words words={words} />
    </>
  )
}

const Words = ({ words }: { words: Word[] }) => (
  <ul className="words compact">
    {words.map((w) => (
      <li key={w.en}>
        <Speaker text={w.en} />
        <div className="word">
          <b lang="en">{w.en}</b>
          <span className="ko">{w.ko}</span>
        </div>
        <Bookmark word={w.en} />
      </li>
    ))}
  </ul>
)

function SentenceGroup({ title, items }: { title: string; items: string[][] }) {
  if (!items.length) return null
  return (
    <>
      <h2>
        {title} {items.length}개
      </h2>
      <Sentences items={items.map(([en, ko]) => ({ en, ko }))} />
    </>
  )
}

const Sentences = ({ items }: { items: { en: string; ko: string; saved?: string }[] }) => (
  <ul className="words compact">
    {items.map(({ en, ko, saved }, i) => (
      <li key={saved ?? i}>
        <Speaker text={en} />
        <div className="word">
          <span lang="en">{en}</span>
          <span className="ko sub">{ko}</span>
        </div>
        {saved && <Bookmark word={saved} name={en} />}
      </li>
    ))}
  </ul>
)
